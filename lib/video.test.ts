import { test } from "node:test";
import assert from "node:assert/strict";
import { youtubeId } from "./video";

test("youtubeId reads watch urls and ignores timestamps", () => {
  assert.equal(youtubeId("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s"), "dQw4w9WgXcQ");
});

test("youtubeId reads youtu.be and shorts", () => {
  assert.equal(youtubeId("https://youtu.be/dQw4w9WgXcQ?si=x"), "dQw4w9WgXcQ");
  assert.equal(youtubeId("https://www.youtube.com/shorts/dQw4w9WgXcQ"), "dQw4w9WgXcQ");
});

test("youtubeId returns null for other hosts", () => {
  assert.equal(youtubeId("https://example.com/video?v=dQw4w9WgXcQ"), null);
  assert.equal(youtubeId("bukan url"), null);
});
