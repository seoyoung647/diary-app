require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

let isConnected = false;
async function connectDB() {
  if (isConnected) return;
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI 환경변수가 설정되지 않았습니다.');
  }
  await mongoose.connect(process.env.MONGODB_URI);
  isConnected = true;
}

const diarySchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});
const Diary = mongoose.models.Diary || mongoose.model('Diary', diarySchema);

const htmlPage = [
  '<!DOCTYPE html>',
  '<html lang="ko">',
  '<head>',
  '  <meta charset="UTF-8" />',
  '  <meta name="viewport" content="width=device-width, initial-scale=1.0" />',
  '  <title>나의 일기장</title>',
  '  <style>',
  '    body { font-family: sans-serif; max-width: 650px; margin: 40px auto; padding: 0 20px; background: #f9f9fb; }',
  '    h1 { text-align: center; color: #333; }',
  '    .form-box { background: #fff; padding: 20px; border-radius: 8px; box-shadow: 0 2px 6px rgba(0,0,0,0.08); margin-bottom: 24px; }',
  '    input, textarea { width: 100%; box-sizing: border-box; margin-bottom: 10px; padding: 10px; border: 1px solid #ddd; border-radius: 5px; }',
  '    button { padding: 8px 14px; border: none; border-radius: 5px; cursor: pointer; font-weight: bold; }',
  '    .btn-add { background: #4f46e5; color: white; width: 100%; padding: 12px; }',
  '    .diary-item { background: #fff; padding: 16px; border-radius: 8px; box-shadow: 0 1px 4px rgba(0,0,0,0.06); margin-bottom: 12px; }',
  '    .diary-title { font-size: 18px; font-weight: bold; margin: 0 0 6px; }',
  '    .diary-date { font-size: 12px; color: #888; margin-bottom: 10px; }',
  '    .diary-content { white-space: pre-wrap; margin-bottom: 12px; color: #444; }',
  '    .btn-edit { background: #f59e0b; color: white; margin-right: 6px; }',
  '    .btn-del { background: #ef4444; color: white; }',
  '  </style>',
  '</head>',
  '<body>',
  '  <h1>나의 일기장</h1>',
  '  <div class="form-box">',
  '    <input type="text" id="title" placeholder="일기 제목을 입력하세요" />',
  '    <textarea id="content" rows="4" placeholder="오늘의 이야기를 적어보세요"></textarea>',
  '    <button type="button" class="btn-add" id="save-btn">일기 저장하기</button>',
  '  </div>',
  '  <div id="diary-list"></div>',
  '  <script>',
  '    document.getElementById("save-btn").addEventListener("click", createDiary);',
  '    document.getElementById("diary-list").addEventListener("click", async function(e) {',
  '      var btn = e.target.closest("button");',
  '      if (!btn) return;',
  '      var id = btn.getAttribute("data-id");',
  '      if (btn.classList.contains("btn-edit")) {',
  '        var oldTitle = decodeURIComponent(btn.getAttribute("data-title") || "");',
  '        var oldContent = decodeURIComponent(btn.getAttribute("data-content") || "");',
  '        var title = prompt("새 제목을 입력하세요:", oldTitle);',
  '        if (title === null) return;',
  '        var content = prompt("새 내용을 입력하세요:", oldContent);',
  '        if (content === null) return;',
  '        var res = await fetch("/api/diaries/" + id, {',
  '          method: "PUT",',
  '          headers: { "Content-Type": "application/json" },',
  '          body: JSON.stringify({ title: title, content: content })',
  '        });',
  '        var data = await res.json().catch(function() { return {}; });',
  '        if (!res.ok) { alert("수정 실패: " + (data.error || res.status)); return; }',
  '        await loadDiaries();',
  '      } else if (btn.classList.contains("btn-del")) {',
  '        if (!confirm("정말 삭제하시겠습니까?")) return;',
  '        var resDel = await fetch("/api/diaries/" + id, { method: "DELETE" });',
  '        var delData = await resDel.json().catch(function() { return {}; });',
  '        if (!resDel.ok) { alert("삭제 실패: " + (delData.error || resDel.status)); return; }',
  '        await loadDiaries();',
  '      }',
  '    });',
  '    async function loadDiaries() {',
  '      var res = await fetch("/api/diaries");',
  '      var data = await res.json().catch(function() { return []; });',
  '      var listEl = document.getElementById("diary-list");',
  '      if (!res.ok || !Array.isArray(data)) {',
  '        listEl.innerHTML = "<div class=\\"diary-item\\">목록 불러오기 실패: " + (data.error || res.status) + "</div>";',
  '        return;',
  '      }',
  '      listEl.innerHTML = data.map(function(d) {',
  '        var encTitle = encodeURIComponent(d.title);',
  '        var encContent = encodeURIComponent(d.content);',
  '        var dateStr = new Date(d.createdAt).toLocaleString("ko-KR");',
  '        return "<div class=\\"diary-item\\">" +',
  '          "<div class=\\"diary-title\\">" + d.title + "</div>" +',
  '          "<div class=\\"diary-date\\">" + dateStr + "</div>" +',
  '          "<div class=\\"diary-content\\">" + d.content + "</div>" +',
  '          "<button type=\\"button\\" class=\\"btn-edit\\" data-id=\\"" + d._id + "\\" data-title=\\"" + encTitle + "\\" data-content=\\"" + encContent + "\\">수정</button>" +',
  '          "<button type=\\"button\\" class=\\"btn-del\\" data-id=\\"" + d._id + "\\">삭제</button>" +',
  '          "</div>";',
  '      }).join("");',
  '    }',
  '    async function createDiary() {',
  '      var title = document.getElementById("title").value.trim();',
  '      var content = document.getElementById("content").value.trim();',
  '      if (!title || !content) { alert("제목과 내용을 모두 입력하세요."); return; }',
  '      var res = await fetch("/api/diaries", {',
  '        method: "POST",',
  '        headers: { "Content-Type": "application/json" },',
  '        body: JSON.stringify({ title: title, content: content })',
  '      });',
  '      var data = await res.json().catch(function() { return {}; });',
  '      if (!res.ok) { alert("저장 실패: " + (data.error || res.status)); return; }',
  '      document.getElementById("title").value = "";',
  '      document.getElementById("content").value = "";',
  '      await loadDiaries();',
  '    }',
  '    loadDiaries();',
  '  </script>',
  '</body>',
  '</html>'
].join('\n');

app.get('/', (req, res) => {
  res.type('html').send(htmlPage);
});

app.get('/api/diaries', async (req, res) => {
  try {
    await connectDB();
    const diaries = await Diary.find().sort({ createdAt: -1 });
    res.json(diaries);
  } catch (err) {
    console.error('GET /api/diaries error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/diaries', async (req, res) => {
  try {
    await connectDB();
    const diary = await Diary.create({
      title: req.body.title,
      content: req.body.content
    });
    res.status(201).json(diary);
  } catch (err) {
    console.error('POST /api/diaries error:', err);
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/diaries/:id', async (req, res) => {
  try {
    await connectDB();
    const updated = await Diary.findByIdAndUpdate(
      req.params.id,
      { title: req.body.title, content: req.body.content },
      { new: true }
    );
    res.json(updated);
  } catch (err) {
    console.error('PUT /api/diaries error:', err);
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/diaries/:id', async (req, res) => {
  try {
    await connectDB();
    await Diary.findByIdAndDelete(req.params.id);
    res.json({ message: '삭제 완료' });
  } catch (err) {
    console.error('DELETE /api/diaries error:', err);
    res.status(400).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
if (require.main === module) {
  app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
}

module.exports = app;