import sqlite3
import sys

connection = sqlite3.connect(sys.argv[1])
print("Appointments table:")
print(connection.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='appointments'").fetchall())
print("Existing columns:")
for column in connection.execute("PRAGMA table_info(appointments)").fetchall():
    print(column)
connection.close()
