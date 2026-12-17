# This is my_applications.py from the app/routes folder

from flask import Blueprint, jsonify, request
from flask_login import login_required, current_user
from app.decorators import applicant_required, verified_required
from app.services.my_applications_service import withdraw_application, delete_application, get_all_my_applications

my_applications_bp = Blueprint('my_applications_bp', __name__, url_prefix='/api/my-applications')

@my_applications_bp.route('/', methods=['GET'])
@login_required
@verified_required
@applicant_required
def get_my_applications():
    try:
        applications = get_all_my_applications(current_user.user_id)
        return jsonify(applications), 200
    except Exception as e:
        return jsonify({'message': 'A server error occurred.'}), 500

@my_applications_bp.route('/<int:application_id>/withdraw', methods=['PUT'])
@login_required
@verified_required
@applicant_required
def withdraw(application_id):
    data = request.get_json()
    if not data or 'reason' not in data:
        return jsonify({"message": "Reason for withdrawal is required."}), 400
    
    reason = data.get('reason')

    try:
        result, status_code = withdraw_application(application_id, current_user.user_id, reason)
        return jsonify(result), status_code
    except Exception as e:
        return jsonify({'message': 'A server error occurred.'}), 500

@my_applications_bp.route('/<int:application_id>', methods=['DELETE'])
@login_required
@verified_required
@applicant_required
def delete(application_id):
    try:
        result, status_code = delete_application(application_id, current_user.user_id)
        return jsonify(result), status_code
    except Exception as e:
        return jsonify({'message': 'A server error occurred.'}), 500