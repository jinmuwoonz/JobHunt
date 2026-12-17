from app import db
from sqlalchemy import text

# --- Custom Exceptions for Service Layer ---

class NotificationNotFound(Exception):
    """Raised when a notification is not found."""
    pass

class PermissionDeniedError(Exception):
    """Raised when a user is not authorized to perform an action."""
    pass


# --- Refactored Service Functions ---

def send_single_notification(user_id, type, message):
    try:
        sql = text("""
            INSERT INTO notification (user_id, type, message) VALUES
            (:user_id, :type, :message)
        """)
        db.session.execute(sql, {'user_id': user_id, 'type': type, 'message': message})
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        print(f'Server error occurred: {e}')
        raise e

def send_multiple_notification(user_ids, type, message):
    """Sends the same notification to multiple users."""
    try:
        if not user_ids:
            return
        notifications_to_insert = [{'user_id': user_id, 'type': type, 'message': message} for user_id in user_ids]
        sql = text("""
            INSERT INTO notification (user_id, type, message) VALUES
            (:user_id, :type, :message)
        """)
        db.session.execute(sql, notifications_to_insert)
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        print(f'Server error occurred: {e}')
        raise e

def get_user_notifications(user_id):
    """Fetches all notifications for a given user, ordered by date."""
    try:
        sql = text("""
            SELECT notif_id, user_id, type, message, date_sent, is_read
            FROM notification
            WHERE user_id = :user_id
            ORDER BY date_sent DESC
        """)
        result = db.session.execute(sql, {'user_id': user_id})
        notifications = [dict(row._mapping) for row in result]
        return notifications
    except Exception as e:
        print(f'Server error occurred: {e}')
        raise e

def mark_notification_as_read(user_id, notif_id):
    """Marks a single notification as read."""
    try:
        get_sql = text("SELECT user_id FROM notification WHERE notif_id = :notif_id")
        result = db.session.execute(get_sql, {'notif_id': notif_id}).fetchone()

        if not result:
            raise NotificationNotFound("Notification not found.")
        
        notif_data = dict(result._mapping)
        if notif_data['user_id'] != user_id:
            raise PermissionDeniedError("You are not authorized to mark this notification as read.")

        update_sql = text("UPDATE notification SET is_read = 1 WHERE notif_id = :notif_id")
        db.session.execute(update_sql, {'notif_id': notif_id})
        db.session.commit()
    except (NotificationNotFound, PermissionDeniedError):
        db.session.rollback()
        print(f'Server error occurred: {e}')
        raise e
    except Exception as e:
        db.session.rollback()
        print(f'Server error occurred: {e}')
        raise e

def delete_notification_for_user(user_id, notif_id):
    """Deletes a single notification."""
    try:
        get_sql = text("SELECT user_id FROM notification WHERE notif_id = :notif_id")
        result = db.session.execute(get_sql, {'notif_id': notif_id}).fetchone()

        if result:
            notif_data = dict(result._mapping)
            if notif_data['user_id'] != user_id:
                raise PermissionDeniedError("You are not authorized to delete this notification.")
            
            delete_sql = text("DELETE FROM notification WHERE notif_id = :notif_id")
            db.session.execute(delete_sql, {'notif_id': notif_id})
            db.session.commit()
    except PermissionDeniedError:
        db.session.rollback()
        print(f'Server error occurred: {e}')
        raise e
    except Exception as e:
        db.session.rollback()
        print(f'Server error occurred: {e}')
        raise e