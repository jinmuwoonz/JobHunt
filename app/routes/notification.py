from flask import Blueprint, jsonify
from flask_login import login_required, current_user
from app.services.notification_service import (
    get_user_notifications,
    mark_notification_as_read,
    delete_notification_for_user,
    NotificationNotFound,
    PermissionDeniedError
)

notification_bp = Blueprint('notification_bp', __name__, url_prefix='/api/notifications')

@notification_bp.route('/', methods=['GET'])
@login_required
def get_notifications():
    """Route to fetch all notifications for the current user."""
    try:
        notifications = get_user_notifications(current_user.user_id)
        return jsonify(notifications), 200
    except Exception as e:
        return jsonify({'message': 'A server error occurred.'}), 500

@notification_bp.route('/<int:notif_id>/read', methods=['PUT'])
@login_required
def read_notification(notif_id):
    """Route to mark a notification as read."""
    try:
        mark_notification_as_read(current_user.user_id, notif_id)
        return jsonify({"message": "Notification marked as read."}), 200
    except NotificationNotFound as e:
        return jsonify({'message': str(e)}), 404
    except PermissionDeniedError as e:
        return jsonify({'message': str(e)}), 403
    except Exception as e:
        return jsonify({'message': 'A server error occurred.'}), 500

@notification_bp.route('/<int:notif_id>', methods=['DELETE'])
@login_required
def delete_single_notification(notif_id):
    """Route to delete a notification."""
    try:
        delete_notification_for_user(current_user.user_id, notif_id)
        return jsonify({"message": "Notification deleted successfully."}), 200
    except PermissionDeniedError as e:
        return jsonify({'message': str(e)}), 403
    except Exception as e:
        return jsonify({'message': 'A server error occurred.'}), 500