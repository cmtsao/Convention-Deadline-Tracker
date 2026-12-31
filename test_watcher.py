import json
import os
import unittest
from unittest.mock import patch
import watcher as w

ROW = dict(bsky_actor="example.org", alley_url="https://example.org", current_cycle={"year": 2027})


class WatcherTests(unittest.TestCase):
    @patch("watcher.extract", return_value={"close_date": "2027-01-24"})
    @patch("watcher.posts", return_value=[("post", "Artist alley apps close Jan 24 2027")])
    @patch("watcher.request", side_effect=AssertionError)
    def test_post_first(self, request, posts, extract):
        self.assertEqual(w.check(ROW, {})[0], "post")
        request.assert_not_called()

    @patch("watcher.extract", return_value={"close_date": None})
    @patch("watcher.posts", side_effect=TimeoutError)
    @patch("watcher.request", return_value="<script>noise</script><main>Applications</main>")
    def test_fallback_and_cache(self, request, posts, extract):
        url, text, result, warning = w.check(ROW, {})
        self.assertEqual(text, "Applications")
        self.assertIn("TimeoutError", warning)
        self.assertIsNone(w.check(ROW, {url: w.hashlib.sha256(text.encode()).hexdigest()})[2])
        extract.assert_called_once()

    @patch.dict(os.environ, GEMINI_API_KEY="mock")
    @patch("watcher.request")
    def test_date_validation(self, request):
        for close in [None, "2027-02-30", "2027-01-01"]:
            data = json.dumps(dict(open_date="2027-01-10", close_date=close))
            request.return_value = json.dumps({"candidates":[{"content":{"parts":[{"text":data}]}}]})
            if close:
                with self.assertRaises(ValueError):
                    w.extract("source", 2027)
            else:
                self.assertIsNone(w.extract("source", 2027)["close_date"])