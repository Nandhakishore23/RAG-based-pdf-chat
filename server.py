import os
import shutil
from flask import Flask, request, jsonify, Response
from flask_cors import CORS
from rag_gemini import build_vectorstore, ask_question, ask_general_ai
from werkzeug.utils import secure_filename
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity
from models import db, User
from flask_bcrypt import Bcrypt
from datetime import timedelta

app = Flask(__name__)
CORS(app)

# Configuration
UPLOAD_FOLDER = 'uploads'
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

# Database & JWT Config
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///site.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['JWT_SECRET_KEY'] = 'super-secret-key-change-this-in-production' # Change this!
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(hours=1)

db.init_app(app)
jwt = JWTManager(app)
bcrypt = Bcrypt(app)

# Create tables within app context
with app.app_context():
    db.create_all()

# Global variable to store the vectorstore
vectorstore = None

def get_vectorstore():
    global vectorstore
    return vectorstore

def initialize_vectorstore(pdf_path):
    global vectorstore
    if os.path.exists(pdf_path):
        print(f"Initializing vectorstore with {pdf_path}...")
        try:
            vectorstore = build_vectorstore(pdf_path)
            print("Vectorstore initialized.")
            return True
        except Exception as e:
            print(f"Failed to initialize vectorstore: {e}")
            return False
    else:
        print(f"Warning: {pdf_path} not found.")
        return False

# ================== Auth Endpoints ==================

@app.route('/auth/register', methods=['POST'])
def register():
    data = request.json
    username = data.get('username')
    password = data.get('password')

    if not username or not password:
        return jsonify({"error": "Username and password required"}), 400

    if User.query.filter_by(username=username).first():
        return jsonify({"error": "Username already exists"}), 400

    hashed_password = bcrypt.generate_password_hash(password).decode('utf-8')
    new_user = User(username=username, password_hash=hashed_password)
    
    try:
        db.session.add(new_user)
        db.session.commit()
        return jsonify({"message": "User registered successfully"}), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/auth/login', methods=['POST'])
def login():
    data = request.json
    username = data.get('username')
    password = data.get('password')

    user = User.query.filter_by(username=username).first()

    if user and bcrypt.check_password_hash(user.password_hash, password):
        access_token = create_access_token(identity=user.username)
        return jsonify({"token": access_token, "username": user.username}), 200
    
    return jsonify({"error": "Invalid credentials"}), 401

@app.route('/auth/logout', methods=['POST'])
def logout():
    # Stateless JWT, client handles logout by deleting token
    return jsonify({"message": "Logout successful"}), 200

# ================== Application Endpoints ==================

@app.route('/health', methods=['GET'])
def health_check():
    status = "healthy" if vectorstore else "waiting_for_pdf"
    return jsonify({"status": status}), 200

@app.route('/upload', methods=['POST'])
@jwt_required()
def upload_file():
    current_user = get_jwt_identity()
    print(f"Upload requested by: {current_user}")
    
    if 'file' not in request.files:
        return jsonify({"error": "No file part"}), 400
    file = request.files['file']
    if file.filename == '':
        return jsonify({"error": "No selected file"}), 400
    
    if file and file.filename.endswith('.pdf'):
        filename = secure_filename(file.filename)
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(filepath)
        
        # Re-initialize vectorstore with new file
        success = initialize_vectorstore(filepath)
        if success:
             return jsonify({"message": "File uploaded and processed successfully", "filename": filename}), 200
        else:
             return jsonify({"error": "Failed to process PDF"}), 500
    else:
        return jsonify({"error": "Invalid file type. Only PDF allowed."}), 400

@app.route('/chat', methods=['POST'])
@jwt_required()
def chat():
    current_user = get_jwt_identity()
    # print(f"Chat requested by: {current_user}")

    data = request.json
    question = data.get('question')
    history = data.get('history', [])
    use_general = data.get('use_general', False)
    
    if not question:
        return jsonify({"error": "No question provided"}), 400
    
    # If general knowledge is requested, bypass vectorstore check
    if use_general:
        def generate():
            try:
                for chunk in ask_general_ai(question, history):
                    yield f"data: {chunk}\n\n"
            except Exception as e:
                print(f"Stream Error: {e}")
                import json
                yield f"data: {json.dumps({'error': str(e)})}\n\n"

        return Response(generate(), mimetype='text/event-stream')

    vs = get_vectorstore()
    if not vs:
        return jsonify({"error": "Please upload a PDF first."}), 400
        
    def generate():
        try:
            for chunk in ask_question(vs, question, history):
                yield f"data: {chunk}\n\n"
        except Exception as e:
            print(f"Stream Error: {e}")
            import json
            yield f"data: {json.dumps({'error': str(e)})}\n\n"

    return Response(generate(), mimetype='text/event-stream')

if __name__ == '__main__':
    # Optional: Try to load default if exists
    # initialize_vectorstore("./UPDATED OOPS.pdf")
    app.run(port=5000, debug=True)
