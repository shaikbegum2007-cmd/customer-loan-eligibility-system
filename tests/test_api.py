import unittest
import hashlib
import os
import tempfile
from datetime import timedelta
from datetime import datetime, timezone
from urllib.parse import parse_qs, urlsplit
from unittest.mock import patch

import bcrypt
from flask_jwt_extended import create_access_token
from werkzeug.security import generate_password_hash

from app import create_app, db
from app.email_delivery import EmailDeliveryError
from app.models import Admin, NotificationPreference, PasswordResetToken, RevokedToken, User, UserAuthState


class LoanApiTests(unittest.TestCase):
    def setUp(self):
        self.app = create_app({
            "TESTING": True,
            "SQLALCHEMY_DATABASE_URI": "sqlite://",
            "SECRET_KEY": "test-only-flask-secret-key",
            "JWT_SECRET_KEY": "test-secret-key-with-at-least-thirty-two-characters",
            "JWT_COOKIE_SECURE": False,
            "PASSWORD_RESET_TTL_MINUTES": 1,
            "FRONTEND_URL": "https://clearpath.test",
        })
        self.client = self.app.test_client()
        with self.app.app_context():
            db.create_all()
            admin = User(name="Test Administrator", email="admin@example.com", password_hash=generate_password_hash("SecurePass123"), role="admin")
            admin.admin = Admin(display_name="Test Administrator")
            db.session.add(admin)
            db.session.commit()

    def tearDown(self):
        with self.app.app_context():
            db.session.remove()
            db.drop_all()

    def register_customer(self):
        response = self.client.post("/api/auth/register", json={
            "full_name": "Aarav Kumar",
            "email": "aarav@example.com",
            "mobile": "+91 9876543210",
            "password": "SecurePass123",
        })
        self.assertEqual(response.status_code, 201)
        self.assertNotIn("access_token", response.get_json())
        self.assertTrue(self.client.get_cookie("access_token_cookie", path="/api").http_only)
        return self.auth_headers()

    def auth_headers(self):
        csrf_cookie = self.client.get_cookie("csrf_access_token")
        return {"X-CSRF-TOKEN": csrf_cookie.value} if csrf_cookie else {}

    def sample_application(self):
        return {
            "full_name": "Aarav Kumar",
            "email": "aarav@example.com",
            "mobile": "+91 9876543210",
            "date_of_birth": "1995-02-14",
            "gender": "Male",
            "address": "VVIT, Nambur, Andhra Pradesh",
            "employment_type": "Salaried",
            "company_name": "Example Technologies",
            "monthly_income": 75000,
            "monthly_expenses": 25000,
            "existing_loan_amount": 50000,
            "existing_emi": 5000,
            "credit_score": 742,
            "work_experience_years": 3,
            "loan_type": "Personal",
            "requested_amount": 500000,
            "tenure_months": 48,
            "purpose": "Home renovation",
        }

    def test_registration_validation_and_duplicate_account(self):
        response = self.client.post("/api/auth/register", json={
            "full_name": "A", "email": "not-an-email", "mobile": "x", "password": "short",
        })
        self.assertEqual(response.status_code, 400)
        self.assertIn("Full name", response.get_json()["error"])
        headers = self.register_customer()
        self.assertTrue(headers["X-CSRF-TOKEN"])
        with self.app.app_context():
            user = User.query.filter_by(email="aarav@example.com").one()
            self.assertTrue(user.password_hash.startswith("$2b$"))
            self.assertTrue(bcrypt.checkpw(b"SecurePass123", user.password_hash.encode("utf-8")))
        profile = self.client.get("/api/auth/me")
        self.assertEqual(profile.get_json()["name"], "Aarav Kumar")
        duplicate = self.client.post("/api/auth/register", json={
            "full_name": "Aarav Kumar",             "email": "aarav@example.com",
            "mobile": "+91 9876543210", "password": "SecurePass123",
        })
        self.assertEqual(duplicate.status_code, 409)
        empty = self.client.post("/api/auth/register", json={})
        self.assertEqual(empty.status_code, 400)
        oversized_password = self.client.post("/api/auth/register", json={
            "full_name": "Aarav Kumar", "email": "long@example.com",
            "mobile": "+91 9876543210", "password": "A" * 73 + "1",
        })
        self.assertEqual(oversized_password.status_code, 400)
        login = self.client.post("/api/auth/login", json={
            "email": "aarav@example.com", "password": "SecurePass123",
        })
        self.assertEqual(login.status_code, 200, login.get_json())

    def test_registration_persists_account_name_and_password_across_app_restart(self):
        with tempfile.TemporaryDirectory() as directory:
            database_path = os.path.join(directory, "auth.sqlite").replace("\\", "/")
            database_uri = f"sqlite:///{database_path}"
            config = {
                "TESTING": True,
                "SQLALCHEMY_DATABASE_URI": database_uri,
                "SECRET_KEY": "test-only-flask-secret-key",
                "JWT_SECRET_KEY": "test-secret-key-with-at-least-thirty-two-characters",
                "JWT_COOKIE_SECURE": False,
            }
            first_app = create_app(config)
            with first_app.app_context():
                db.create_all()
            registration = first_app.test_client().post("/api/auth/register", json={
                "full_name": "Persistent Customer",
                "email": "persistent@example.com",
                "mobile": "+91 9876543210",
                "password": "SecurePass123",
            })
            self.assertEqual(registration.status_code, 201, registration.get_json())

            restarted_app = create_app(config)
            login = restarted_app.test_client().post("/api/auth/login", json={
                "email": "persistent@example.com",
                "password": "SecurePass123",
            })
            self.assertEqual(login.status_code, 200, login.get_json())
            self.assertEqual(login.get_json()["user"]["name"], "Persistent Customer")

            with restarted_app.app_context():
                user = User.query.filter_by(email="persistent@example.com").one()
                self.assertTrue(bcrypt.checkpw(b"SecurePass123", user.password_hash.encode("utf-8")))

            with first_app.app_context():
                db.session.remove()
                db.engine.dispose()
            with restarted_app.app_context():
                db.session.remove()
                db.engine.dispose()

    def test_application_calculation_is_persisted_and_customer_data_is_scoped(self):
        headers = self.register_customer()
        preview = self.client.post("/api/eligibility/calculate", json=self.sample_application(), headers=headers)
        self.assertEqual(preview.status_code, 200, preview.get_json())
        self.assertTrue(preview.get_json()["eligible"])
        self.assertEqual(self.client.get("/api/customer/dashboard", headers=headers).get_json()["counts"]["total"], 0)

        response = self.client.post("/api/applications", json=self.sample_application(), headers=headers)
        self.assertEqual(response.status_code, 201, response.get_json())
        payload = response.get_json()
        self.assertEqual(payload["status"], "Submitted")
        self.assertTrue(payload["eligibility"]["eligible"])
        self.assertGreater(payload["eligibility"]["eligible_amount"], 0)
        self.assertGreater(payload["eligibility"]["estimated_emi"], 0)
        self.assertTrue(payload["eligibility"]["reasons"])

        dashboard = self.client.get("/api/customer/dashboard", headers=headers).get_json()
        self.assertEqual(dashboard["counts"]["total"], 1)
        self.assertEqual(dashboard["counts"]["pending"], 1)
        self.assertNotIn("financial", dashboard["applications"][0])

    def test_admin_review_and_role_protection(self):
        customer_headers = self.register_customer()
        created = self.client.post("/api/applications", json=self.sample_application(), headers=customer_headers)
        application_id = created.get_json()["id"]

        forbidden = self.client.get("/api/admin/dashboard", headers=customer_headers)
        self.assertEqual(forbidden.status_code, 403)

        bad_admin_login = self.client.post("/api/auth/admin/login", json={
            "email": "aarav@example.com", "password": "SecurePass123",
        })
        self.assertEqual(bad_admin_login.status_code, 403)
        admin_login = self.client.post("/api/auth/admin/login", json={
            "email": "admin@example.com", "password": "SecurePass123",
        })
        self.assertEqual(admin_login.status_code, 200, admin_login.get_json())
        admin_headers = self.auth_headers()

        admin_list = self.client.get("/api/admin/applications", headers=admin_headers)
        self.assertEqual(admin_list.status_code, 200)
        self.assertIn("financial", admin_list.get_json()[0])
        updated = self.client.patch(f"/api/admin/applications/{application_id}", json={
            "status": "Approved", "remarks": "Academic demonstration review completed.",
        }, headers=admin_headers)
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.get_json()["status"], "Approved")
        self.assertEqual(updated.get_json()["status_history"][-1]["status"], "Approved")

        dashboard = self.client.get("/api/admin/dashboard", headers=admin_headers).get_json()
        self.assertEqual(dashboard["counts"]["approved"], 1)
        self.assertEqual(dashboard["customers"], 1)

        self.client.post("/api/auth/login", json={
            "email": "aarav@example.com", "password": "SecurePass123",
        })
        customer_headers = self.auth_headers()
        customer_view = self.client.get(f"/api/applications/{application_id}", headers=customer_headers)
        self.assertEqual(customer_view.get_json()["status"], "Approved")

    def test_application_rejects_mismatched_identity_and_invalid_score(self):
        headers = self.register_customer()
        values = self.sample_application()
        values["email"] = "someone-else@example.com"
        mismatch = self.client.post("/api/applications", json=values, headers=headers)
        self.assertEqual(mismatch.status_code, 400)
        values["email"] = "aarav@example.com"
        values["credit_score"] = 1000
        invalid_score = self.client.post("/api/applications", json=values, headers=headers)
        self.assertEqual(invalid_score.status_code, 400)

    def test_login_rejects_empty_unknown_and_incorrect_credentials(self):
        missing = self.client.post("/api/auth/login", json={})
        self.assertEqual(missing.status_code, 401)
        unknown = self.client.post("/api/auth/login", json={
            "email": "nobody@example.com", "password": "SecurePass123",
        })
        self.assertEqual(unknown.status_code, 401)
        wrong_password = self.client.post("/api/auth/login", json={
            "email": "admin@example.com", "password": "WrongPass123",
        })
        self.assertEqual(wrong_password.status_code, 401)
        valid = self.client.post("/api/auth/login", json={
            "email": "ADMIN@example.com", "password": "SecurePass123",
        })
        self.assertEqual(valid.status_code, 200, valid.get_json())
        self.assertEqual(valid.get_json()["user"]["role"], "admin")
        with self.app.app_context():
            admin = User.query.filter_by(email="admin@example.com").one()
            self.assertTrue(admin.password_hash.startswith("$2b$"))

    def test_invalid_missing_expired_and_revoked_sessions(self):
        unauthenticated = self.client.get("/api/customer/dashboard")
        self.assertEqual(unauthenticated.status_code, 401)

        self.client.set_cookie("access_token_cookie", "not-a-jwt", path="/api")
        invalid = self.client.get("/api/auth/me")
        self.assertEqual(invalid.status_code, 401)

        with self.app.app_context():
            expired_token = create_access_token("1", expires_delta=timedelta(seconds=-1))
        self.client.set_cookie("access_token_cookie", expired_token, path="/api")
        expired = self.client.get("/api/auth/me")
        self.assertEqual(expired.status_code, 401)

        headers = self.register_customer()
        token = self.client.get_cookie("access_token_cookie", path="/api").value
        csrf_missing = self.client.post("/api/auth/logout")
        self.assertEqual(csrf_missing.status_code, 401)
        self.client.post("/api/auth/login", json={
            "email": "aarav@example.com", "password": "SecurePass123",
        })
        headers = self.auth_headers()
        token = self.client.get_cookie("access_token_cookie", path="/api").value
        logout = self.client.post("/api/auth/logout", headers=headers)
        self.assertEqual(logout.status_code, 200, logout.get_json())
        self.assertIsNone(self.client.get_cookie("access_token_cookie", path="/api"))
        with self.app.app_context():
            self.assertEqual(RevokedToken.query.count(), 1)

        self.client.set_cookie("access_token_cookie", token, path="/api")
        replayed = self.client.get("/api/auth/me")
        self.assertEqual(replayed.status_code, 401)

    def test_notification_preferences_are_authenticated_validated_and_persisted(self):
        headers = self.register_customer()
        defaults = self.client.get("/api/auth/notifications")
        self.assertEqual(defaults.status_code, 200)
        self.assertEqual(defaults.get_json()["preferences"], {
            "email_notifications": True,
            "push_notifications": False,
            "important_updates": True,
            "account_security_alerts": True,
        })
        self.assertEqual(self.app.test_client().get("/api/auth/notifications").status_code, 401)

        invalid = self.client.put("/api/auth/notifications", json={
            "email_notifications": True,
            "push_notifications": "false",
            "important_updates": False,
            "account_security_alerts": True,
        }, headers=headers)
        self.assertEqual(invalid.status_code, 400)

        submitted = {
            "email_notifications": False,
            "push_notifications": True,
            "important_updates": False,
            "account_security_alerts": True,
        }
        saved = self.client.put("/api/auth/notifications", json=submitted, headers=headers)
        self.assertEqual(saved.status_code, 200, saved.get_json())
        self.assertEqual(saved.get_json()["preferences"], submitted)
        reloaded = self.client.get("/api/auth/notifications")
        self.assertEqual(reloaded.status_code, 200)
        self.assertEqual(reloaded.get_json()["preferences"], submitted)
        with self.app.app_context():
            user = User.query.filter_by(email="aarav@example.com").one()
            preferences = db.session.get(NotificationPreference, user.id)
            self.assertFalse(preferences.email_notifications)
            self.assertTrue(preferences.push_notifications)

    def test_password_update_verifies_current_password_and_revokes_other_sessions(self):
        headers = self.register_customer()
        token = self.client.get_cookie("access_token_cookie", path="/api").value
        other_client = self.app.test_client()
        other_client.set_cookie("access_token_cookie", token, path="/api")
        other_client.set_cookie("csrf_access_token", headers["X-CSRF-TOKEN"], path="/")

        invalid_current = self.client.post("/api/auth/password/update", json={
            "current_password": "WrongPass123",
            "new_password": "AnotherPass456",
            "confirm_password": "AnotherPass456",
        }, headers=headers)
        self.assertEqual(invalid_current.status_code, 400)

        mismatch = self.client.post("/api/auth/password/update", json={
            "current_password": "SecurePass123",
            "new_password": "AnotherPass456",
            "confirm_password": "DifferentPass789",
        }, headers=headers)
        self.assertEqual(mismatch.status_code, 400)

        changed = self.client.post("/api/auth/password/update", json={
            "current_password": "SecurePass123",
            "new_password": "AnotherPass456",
            "confirm_password": "AnotherPass456",
        }, headers=headers)
        self.assertEqual(changed.status_code, 200, changed.get_json())
        self.assertEqual(self.client.get("/api/auth/me").status_code, 200)
        self.assertEqual(other_client.get("/api/auth/me").status_code, 401)
        with self.app.app_context():
            user = User.query.filter_by(email="aarav@example.com").one()
            self.assertTrue(bcrypt.checkpw(b"AnotherPass456", user.password_hash.encode("utf-8")))
            self.assertEqual(db.session.get(UserAuthState, user.id).session_version, 1)

        old_login = self.client.post("/api/auth/login", json={
            "email": "aarav@example.com", "password": "SecurePass123",
        })
        self.assertEqual(old_login.status_code, 401)
        new_login = self.client.post("/api/auth/login", json={
            "email": "aarav@example.com", "password": "AnotherPass456",
        })
        self.assertEqual(new_login.status_code, 200)

    def test_password_reset_is_generic_hashed_expiring_and_one_time(self):
        self.register_customer()
        with patch("app.routes.send_password_reset_email") as send_email:
            response = self.client.post("/api/auth/password-reset/request", json={
                "email": "aarav@example.com",
            })
        self.assertEqual(response.status_code, 200)
        generic_message = response.get_json()["message"]
        send_email.assert_called_once()
        reset_url = send_email.call_args.args[1]
        self.assertTrue(reset_url.startswith("https://clearpath.test/reset-password#token="))
        token = parse_qs(urlsplit(reset_url).fragment)["token"][0]
        token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
        with self.app.app_context():
            reset_record = db.session.get(PasswordResetToken, token_hash)
            self.assertIsNotNone(reset_record)
            self.assertNotEqual(reset_record.token_hash, token)
            lifetime = reset_record.expires_at.replace(tzinfo=timezone.utc) - reset_record.created_at.replace(tzinfo=timezone.utc)
            self.assertGreater(lifetime, timedelta(seconds=59))
            self.assertLessEqual(lifetime, timedelta(minutes=1))

        with patch("app.routes.send_password_reset_email") as send_unknown:
            unknown = self.client.post("/api/auth/password-reset/request", json={
                "email": "not-registered@example.com",
            })
        self.assertEqual(unknown.status_code, 200)
        self.assertEqual(unknown.get_json()["message"], generic_message)
        send_unknown.assert_not_called()

        reset = self.client.post("/api/auth/password-reset/confirm", json={
            "token": token,
            "new_password": "ResetPass456",
            "confirm_password": "ResetPass456",
        })
        self.assertEqual(reset.status_code, 200, reset.get_json())
        self.assertIsNone(self.client.get_cookie("access_token_cookie", path="/api"))
        with self.app.app_context():
            user = User.query.filter_by(email="aarav@example.com").one()
            self.assertTrue(bcrypt.checkpw(b"ResetPass456", user.password_hash.encode("utf-8")))
        replay = self.client.post("/api/auth/password-reset/confirm", json={
            "token": token,
            "new_password": "ResetPass789",
            "confirm_password": "ResetPass789",
        })
        self.assertEqual(replay.status_code, 400)
        self.assertEqual(self.client.post("/api/auth/login", json={
            "email": "aarav@example.com", "password": "ResetPass456",
        }).status_code, 200)

    def test_password_reset_expiry_and_email_delivery_failure(self):
        self.register_customer()
        with patch("app.routes.send_password_reset_email") as send_email:
            requested = self.client.post("/api/auth/password-reset/request", json={
                "email": "aarav@example.com",
            })
        self.assertEqual(requested.status_code, 200)
        token = parse_qs(urlsplit(send_email.call_args.args[1]).fragment)["token"][0]
        with self.app.app_context():
            reset_record = db.session.get(PasswordResetToken, hashlib.sha256(token.encode("utf-8")).hexdigest())
            reset_record.expires_at = datetime.now(timezone.utc) - timedelta(seconds=1)
            db.session.commit()
        expired = self.client.post("/api/auth/password-reset/confirm", json={
            "token": token,
            "new_password": "ExpiredPass456",
            "confirm_password": "ExpiredPass456",
        })
        self.assertEqual(expired.status_code, 400)

        with patch("app.routes.send_password_reset_email", side_effect=EmailDeliveryError("offline")):
            failed_delivery = self.client.post("/api/auth/password-reset/request", json={
                "email": "admin@example.com",
            })
        self.assertEqual(failed_delivery.status_code, 503)
        with self.app.app_context():
            self.assertEqual(PasswordResetToken.query.filter_by(user_id=1).count(), 0)


if __name__ == "__main__":
    unittest.main()
