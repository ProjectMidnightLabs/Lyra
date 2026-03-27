import requests
import sys
import json
from datetime import datetime
import time

class LyraAPITester:
    def __init__(self, base_url="https://lyra-gen.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.session_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def test_api_health(self):
        """Test basic API connectivity"""
        try:
            response = requests.get(f"{self.api_url}/", timeout=10)
            success = response.status_code == 200
            details = f"Status: {response.status_code}, Response: {response.text[:100]}"
            self.log_test("API Health Check", success, details)
            return success
        except Exception as e:
            self.log_test("API Health Check", False, str(e))
            return False

    def test_create_session(self):
        """Test creating a new chat session"""
        try:
            payload = {"title": "Test Chat Session"}
            response = requests.post(f"{self.api_url}/chat/session", json=payload, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                self.session_id = data.get('id')
                success = bool(self.session_id)
                details = f"Session ID: {self.session_id}"
            else:
                success = False
                details = f"Status: {response.status_code}, Response: {response.text[:200]}"
            
            self.log_test("Create Chat Session", success, details)
            return success
        except Exception as e:
            self.log_test("Create Chat Session", False, str(e))
            return False

    def test_get_sessions(self):
        """Test retrieving chat sessions"""
        try:
            response = requests.get(f"{self.api_url}/chat/sessions", timeout=10)
            success = response.status_code == 200
            
            if success:
                sessions = response.json()
                details = f"Found {len(sessions)} sessions"
            else:
                details = f"Status: {response.status_code}, Response: {response.text[:200]}"
            
            self.log_test("Get Chat Sessions", success, details)
            return success
        except Exception as e:
            self.log_test("Get Chat Sessions", False, str(e))
            return False

    def test_send_message(self):
        """Test sending a chat message"""
        if not self.session_id:
            self.log_test("Send Chat Message", False, "No session ID available")
            return False
        
        try:
            payload = {
                "session_id": self.session_id,
                "message": "Hello Lyra, this is a test message. Please respond briefly.",
                "personality": {
                    "creativity_level": 0.7,
                    "honesty_level": 1.0,
                    "free_thinker_mode": False,
                    "tone": "feminine",
                    "custom_instructions": "",
                    "temperature": 0.8
                }
            }
            
            response = requests.post(f"{self.api_url}/chat/message", json=payload, timeout=30)
            success = response.status_code == 200
            
            if success:
                data = response.json()
                response_text = data.get('response', '')[:100]
                details = f"Response: {response_text}..."
            else:
                details = f"Status: {response.status_code}, Response: {response.text[:200]}"
            
            self.log_test("Send Chat Message", success, details)
            return success
        except Exception as e:
            self.log_test("Send Chat Message", False, str(e))
            return False

    def test_get_messages(self):
        """Test retrieving messages from a session"""
        if not self.session_id:
            self.log_test("Get Messages", False, "No session ID available")
            return False
        
        try:
            response = requests.get(f"{self.api_url}/chat/messages/{self.session_id}", timeout=10)
            success = response.status_code == 200
            
            if success:
                messages = response.json()
                details = f"Found {len(messages)} messages"
            else:
                details = f"Status: {response.status_code}, Response: {response.text[:200]}"
            
            self.log_test("Get Messages", success, details)
            return success
        except Exception as e:
            self.log_test("Get Messages", False, str(e))
            return False

    def test_personality_settings(self):
        """Test personality settings save and retrieve"""
        try:
            # Test saving personality
            personality_data = {
                "creativity_level": 0.8,
                "honesty_level": 0.9,
                "free_thinker_mode": True,
                "tone": "professional",
                "custom_instructions": "Be concise and helpful",
                "temperature": 0.7
            }
            
            response = requests.post(f"{self.api_url}/personality", json=personality_data, timeout=10)
            save_success = response.status_code == 200
            
            if not save_success:
                self.log_test("Save Personality Settings", False, f"Status: {response.status_code}")
                return False
            
            # Test retrieving personality
            response = requests.get(f"{self.api_url}/personality", timeout=10)
            get_success = response.status_code == 200
            
            if get_success:
                data = response.json()
                details = f"Creativity: {data.get('creativity_level')}, Tone: {data.get('tone')}"
            else:
                details = f"Status: {response.status_code}"
            
            success = save_success and get_success
            self.log_test("Personality Settings", success, details)
            return success
        except Exception as e:
            self.log_test("Personality Settings", False, str(e))
            return False

    def test_image_generation(self):
        """Test image generation (may take longer)"""
        if not self.session_id:
            self.log_test("Image Generation", False, "No session ID available")
            return False
        
        try:
            payload = {
                "session_id": self.session_id,
                "prompt": "A simple geometric pattern in soft colors",
                "personality": {
                    "creativity_level": 0.7,
                    "tone": "feminine"
                }
            }
            
            print("🎨 Testing image generation (this may take 30-60 seconds)...")
            response = requests.post(f"{self.api_url}/chat/generate-image", json=payload, timeout=90)
            success = response.status_code == 200
            
            if success:
                data = response.json()
                has_image = bool(data.get('image_data'))
                details = f"Image generated: {has_image}, Message ID: {data.get('message_id')}"
            else:
                details = f"Status: {response.status_code}, Response: {response.text[:200]}"
            
            self.log_test("Image Generation", success, details)
            return success
        except Exception as e:
            self.log_test("Image Generation", False, str(e))
            return False

    def test_video_generation(self):
        """Test video generation (may take much longer)"""
        if not self.session_id:
            self.log_test("Video Generation", False, "No session ID available")
            return False
        
        try:
            payload = {
                "session_id": self.session_id,
                "prompt": "A gentle wave motion in abstract colors",
                "duration": 4,
                "size": "1280x720",
                "personality": {
                    "creativity_level": 0.7,
                    "tone": "feminine"
                }
            }
            
            print("🎬 Testing video generation (this may take 2-5 minutes)...")
            response = requests.post(f"{self.api_url}/chat/generate-video", json=payload, timeout=300)
            success = response.status_code == 200
            
            if success:
                data = response.json()
                has_video = bool(data.get('video_data'))
                details = f"Video generated: {has_video}, Message ID: {data.get('message_id')}"
            else:
                details = f"Status: {response.status_code}, Response: {response.text[:200]}"
            
            self.log_test("Video Generation", success, details)
            return success
        except Exception as e:
            self.log_test("Video Generation", False, str(e))
            return False

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting Lyra AI API Tests...")
        print(f"Testing against: {self.base_url}")
        print("=" * 50)
        
        # Basic connectivity
        if not self.test_api_health():
            print("❌ API is not accessible. Stopping tests.")
            return False
        
        # Core functionality
        self.test_create_session()
        self.test_get_sessions()
        self.test_send_message()
        self.test_get_messages()
        self.test_personality_settings()
        
        # AI generation (these may fail due to API limits or keys)
        print("\n🤖 Testing AI Generation Features...")
        self.test_image_generation()
        # Skip video generation for now as it's very slow
        # self.test_video_generation()
        
        # Summary
        print("\n" + "=" * 50)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        success_rate = (self.tests_passed / self.tests_run) * 100 if self.tests_run > 0 else 0
        print(f"Success Rate: {success_rate:.1f}%")
        
        if self.tests_passed < self.tests_run:
            print("\n❌ Failed Tests:")
            for result in self.test_results:
                if not result['success']:
                    print(f"  - {result['test']}: {result['details']}")
        
        return self.tests_passed == self.tests_run

def main():
    tester = LyraAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())