# pip install google-genai langchain_community faiss-cpu pypdf

import os
from google import genai
from typing import List
from langchain_community.document_loaders import PyPDFLoader
from langchain.text_splitter import CharacterTextSplitter
from langchain_community.vectorstores import FAISS
from langchain.schema import Document
from langchain.schema.embeddings import Embeddings

# ================== 1. Setup Gemini client ==================
os.environ["GEMINI_API_KEY"] = "AIzaSyDWF0v2n0re1r6uc-XYdTHzBo__ek2O3ys"
gemini_client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

# ================== 2. Wrapper class for Gemini embeddings ==================
class GeminiEmbeddings(Embeddings):
    def __init__(self, client, model="gemini-embedding-001"):
        self.client = client
        self.model = model

    def embed_documents(self, texts: List[str]) -> List[List[float]]:
        results = []
        for text in texts:
            retry_count = 0
            max_retries = 5
            while retry_count < max_retries:
                try:
                    resp = self.client.models.embed_content(model=self.model, contents=text)
                    # resp.embeddings is a list; take the first
                    results.append(resp.embeddings[0].values)
                    break 
                except Exception as e:
                    if "429" in str(e) or "RESOURCE_EXHAUSTED" in str(e):
                        retry_count += 1
                        wait_time = 2 ** retry_count
                        print(f"Rate limit hit. Retrying in {wait_time}s...")
                        import time
                        time.sleep(wait_time)
                    else:
                        raise e
            if retry_count == max_retries:
                raise Exception("Max retries exceeded for embedding")
        return results

    def embed_query(self, text: str) -> List[float]:
        resp = self.client.models.embed_content(model=self.model, contents=text)
        return resp.embeddings[0].values

# ================== 3. Build vectorstore from PDF ==================
def build_vectorstore(pdf_path: str):
    loader = PyPDFLoader(pdf_path)
    documents = loader.load()

    splitter = CharacterTextSplitter(chunk_size=500, chunk_overlap=50)
    split_docs = splitter.split_documents(documents)

    # Initialize Gemini embeddings
    gemini_embeddings = GeminiEmbeddings(gemini_client)

    # Build FAISS vectorstore
    vector_index = FAISS.from_documents(split_docs, embedding=gemini_embeddings)
    return vector_index

# ================== 4. Generate answer with Gemini ==================
def generate_answer_stream(prompt: str):
    retry_count = 0
    max_retries = 5
    while retry_count < max_retries:
        try:
            # Call streaming method
            response_stream = gemini_client.models.generate_content_stream(
                model="gemini-flash-lite-latest",
                contents=prompt
            )
            for chunk in response_stream:
                if chunk.text:
                    yield chunk.text
            return
        except Exception as e:
            if "429" in str(e) or "RESOURCE_EXHAUSTED" in str(e):
                retry_count += 1
                wait_time = 2 ** retry_count + 5 
                print(f"Generative rate limit hit. Retrying in {wait_time}s...")
                import time
                time.sleep(wait_time)
            else:
                print(f"Gemini API Error: {e}")
                raise e
    raise Exception("Rate limit exceeded. Please wait a minute and try again.")

# ================== 5. RAG chain: retrieval + generation ==================
# ================== 5. RAG chain: retrieval + generation ==================
def ask_question(vectorstore, question: str, chat_history: List[dict] = []):
    # Embed question
    q_emb = vectorstore.embeddings.embed_query(question)
    # Retrieve top 3 relevant chunks
    docs_and_scores = vectorstore.similarity_search_by_vector(q_emb, k=3)
    
    # Extract sources and YIELD immediately
    sources = [d.page_content for d in docs_and_scores]
    # Yield sources as the first event
    import json
    yield json.dumps({"sources": sources})

    # Format Chat History
    history_text = ""
    if chat_history:
        history_text = "Chat History:\n" + "\n".join(
            [f"{'User' if not msg.get('isAi') else 'AI'}: {msg.get('content')}" for msg in chat_history]
        ) + "\n\n"

    # Build context + prompt
    context = "\n\n".join([d.page_content for d in docs_and_scores])
    
    prompt = f"""You are a helpful assistant answering based on the provided Context.
    
Chat History (for reference only, prioritize the new Context below):
{history_text}

Context:
{context}

Question: {question}

Instructions:
1. Answer the Question using ONLY the Context above.
2. If the answer is NOT in the Context, say exactly 'I cannot find the answer in the provided document'.
3. Do NOT refer to previous refusals in the chat history. Start fresh for this question.

Answer:"""

    # Generate answer via Gemini Stream
    for chunk in generate_answer_stream(prompt):
        # Yield text chunks wrapped in JSON for easy parsing by frontend
        yield json.dumps({"text": chunk})

def ask_general_ai(question: str, chat_history: List[dict] = []):
    history_text = ""
    if chat_history:
        history_text = "Chat History:\n" + "\n".join(
            [f"{'User' if not msg.get('isAi') else 'AI'}: {msg.get('content')}" for msg in chat_history]
        ) + "\n\n"
        
    prompt = f"{history_text}Question: {question}\nAnswer:"
    
    import json
    # Yield empty sources for consistency
    yield json.dumps({"sources": []})
    
    for chunk in generate_answer_stream(prompt):
        yield json.dumps({"text": chunk})

# ================== 6. Main loop ==================
if __name__ == "__main__":
    # Replace with your PDF path
    vectorstore = build_vectorstore("./UPDATED OOPS.pdf")
    print("RAG system ready. Ask anything (type 'exit' to quit).")

    while True:
        q = input("> ")
        if q.lower().strip() == "exit":
            break
        ans = ask_question(vectorstore, q)
        print("Answer:", ans)
