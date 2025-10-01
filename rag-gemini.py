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
os.environ["GEMINI_API_KEY"] = "AIzaSyBYoso0Ff35qfnkM4KwrQwYEbqB-4jkQnE"
gemini_client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

# ================== 2. Wrapper class for Gemini embeddings ==================
class GeminiEmbeddings(Embeddings):
    def __init__(self, client, model="gemini-embedding-001"):
        self.client = client
        self.model = model

    def embed_documents(self, texts: List[str]) -> List[List[float]]:
        results = []
        for text in texts:
            resp = self.client.models.embed_content(model=self.model, contents=text)
            # resp.embeddings is a list; take the first
            results.append(resp.embeddings[0].values)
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
def generate_answer(prompt: str):
    resp = gemini_client.models.generate_content(
        model="gemini-2.5-flash",
        contents=prompt
    )
    return resp.text

# ================== 5. RAG chain: retrieval + generation ==================
def ask_question(vectorstore, question: str):
    # Embed question
    q_emb = vectorstore.embeddings.embed_query(question)
    # Retrieve top 3 relevant chunks
    docs_and_scores = vectorstore.similarity_search_by_vector(q_emb, k=3)
    # Build context + prompt
    context = "\n\n".join([d.page_content for d in docs_and_scores])
    prompt = f"Use the following context to answer the question:\n{context}\n\nQuestion: {question}\nAnswer:"
    # Generate answer via Gemini
    answer = generate_answer(prompt)
    return answer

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
