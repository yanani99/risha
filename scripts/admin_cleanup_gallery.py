import os
import sqlite3


def main():
    db_path = os.getenv("GALLERY_DB_PATH", "/data/gallery.db")
    conn = sqlite3.connect(db_path)
    cur = conn.cursor()

    cur.execute("SELECT id, name, comment FROM designs ORDER BY id DESC LIMIT 20")
    before = cur.fetchall()
    print("before_count", len(before))

    cur.execute(
        """
        DELETE FROM designs
        WHERE name LIKE '%DROP TABLE%'
           OR comment LIKE '%onerror%'
           OR comment LIKE '%<script%'
        """
    )
    deleted = cur.rowcount
    conn.commit()

    cur.execute("SELECT id, name, comment FROM designs ORDER BY id DESC LIMIT 20")
    after = cur.fetchall()
    print("deleted", deleted)
    print("after_count", len(after))

    conn.close()


if __name__ == "__main__":
    main()
