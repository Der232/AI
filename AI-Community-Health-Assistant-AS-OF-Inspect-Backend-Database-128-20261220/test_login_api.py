import json
import getpass
import urllib.request
import urllib.error

username = input("Username: ").strip()
password = getpass.getpass("Password (hidden): ")

payload = json.dumps({
    "username": username,
    "password": password
}).encode("utf-8")

request = urllib.request.Request(
    "http://127.0.0.1:8000/api/auth/login",
    data=payload,
    headers={"Content-Type": "application/json"},
    method="POST"
)

try:
    with urllib.request.urlopen(request, timeout=15) as response:
        result = json.loads(response.read().decode("utf-8"))
        print("API status:", response.status)
        print("Login successful:", bool(result.get("access_token")))
        print("User role:", result.get("user", {}).get("role", "Not returned"))

except urllib.error.HTTPError as error:
    print("API status:", error.code)
    print("Login failed:", error.read().decode("utf-8"))

except Exception as error:
    print("Connection error:", str(error))
