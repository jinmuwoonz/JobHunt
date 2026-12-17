from flask import Blueprint, jsonify

home_bp = Blueprint('home_bp', __name__)

@home_bp.route('/')
@home_bp.route('/home')
def home():
    """Provides a basic API welcome message."""
    return jsonify({'message': 'Welcome to the JobHunt API'}), 200