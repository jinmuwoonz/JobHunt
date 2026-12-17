from flask import Blueprint, request, jsonify
from flask_login import login_required, current_user, logout_user
from app.decorators import verified_required
from app.services.profile_service import (
    get_full_profile, 
    update_user_profile,
    change_profile_picture,
    delete_profile_picture,
    delete_account_and_files
)
from app.models import db, UserType, Job, JobApplication, JobStatus, JobApplicationStatus, Employer
from sqlalchemy.exc import IntegrityError 

profile_bp = Blueprint('profile_bp', __name__, url_prefix='/api/profile')

@profile_bp.route('/', methods=['GET'])
@login_required
@verified_required
def get_profile():
    try:
        profile_data = get_full_profile(current_user)
        if not profile_data:
            return jsonify({'message': 'Profile not found.'}), 404
        return jsonify(profile_data), 200
    except Exception as e:
        return jsonify({'message': f'An error occurred while fetching profile: {str(e)}'}), 500

@profile_bp.route('/', methods=['PUT'])
@login_required
@verified_required
def update_profile():
    """Updates the current user's profile with validation."""
    data = request.get_json()
    if not data:
        return jsonify({'message': 'No input data provided'}), 400
    
    try:
        if current_user.user_type == UserType.E and 'business_title' in data:
            new_title = data['business_title']
            
            # Filter: Title matches AND User ID is NOT the current user
            existing_employer = Employer.query.filter_by(business_title=new_title).first()
            
            if existing_employer and existing_employer.user_id != current_user.user_id:
                return jsonify({'message': f"The business name '{new_title}' is already taken."}), 400

        updated_profile = update_user_profile(current_user, data)
        return jsonify(updated_profile), 200

    except IntegrityError:
        db.session.rollback() # Cancel the transaction
        return jsonify({'message': 'The business name is already taken. Please choose another.'}), 400
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'An error occurred while updating profile: {str(e)}'}), 500

@profile_bp.route('/picture', methods=['POST'])
@login_required
@verified_required
def upload_profile_picture():
    if 'profile_picture' not in request.files:
        return jsonify({'message': 'No picture file provided'}), 400
    
    file = request.files['profile_picture']
    if file.filename == '':
        return jsonify({'message': 'No selected file'}), 400

    if not file:
        return jsonify({'message': 'Invalid file'}), 400
    
    try:
        # All file handling logic is now in the service layer
        new_url = change_profile_picture(current_user, file)
        return jsonify({'message': 'Profile picture uploaded successfully', 'url': new_url}), 200
    except Exception as e:
        return jsonify({'message': f'An error occurred: {str(e)}'}), 500


@profile_bp.route('/picture', methods=['DELETE'])
@login_required
@verified_required
def remove_profile_picture():
    try:
        # All file and DB logic is now in the service layer
        delete_profile_picture(current_user.user_id)
        return jsonify({'message': 'Profile picture removed successfully'}), 200
    except Exception as e:
        return jsonify({'message': f'An error occurred: {str(e)}'}), 500

@profile_bp.route('/', methods=['DELETE'])
@login_required
def delete_account():
    # --- Business logic checks remain in the route to provide clear user feedback ---
    if current_user.user_type == UserType.A:
        has_active_apps = JobApplication.query.filter_by(applicant_id=current_user.user_id).filter(
            JobApplication.status.in_([JobApplicationStatus.Pending, JobApplicationStatus.Accepted])
        ).first()
        
        if has_active_apps:
            return jsonify({
                'error': 'Cannot delete account. You still have Pending or Accepted applications. Please withdraw them first.'
            }), 400

    elif current_user.user_type == UserType.E:
        has_open_jobs = Job.query.filter_by(employer_id=current_user.user_id, status=JobStatus.Open).first()
        
        if has_open_jobs:
            return jsonify({
                'error': 'Cannot delete account. You still have Open job postings. Please close them first.'
            }), 400

    try:
        # All deletion logic for files and DB records is now in the service layer
        delete_account_and_files(current_user)
        logout_user()
        return jsonify({'message': 'Account deleted successfully.'}), 200

    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'An error occurred: {str(e)}'}), 500