import React, { useEffect, useRef, useState } from "react";
import "./App.css";

export default function App() {
  const [entries, setEntries] = useState(() => {
    try { return JSON.parse(localStorage.getItem("bubbleEntries") || "[]"); }
    catch { return []; }
  });
  const [input, setInput] = useState("");
  const [selectedTags, setSelectedTags] = useState([]);
  const [sortByTag, setSortByTag] = useState(false);
  const [selectedDate, setSelectedDate] = useState("");
  const [typeFilter, setTypeFilter] = useState("all"); // all | notes | tasks
  const [statusFilter, setStatusFilter] = useState("all"); // all | incomplete | completed
  const [statusSort, setStatusSort] = useState("none"); // none | incompleteFirst | completedFirst

  const [editingId, setEditingId] = useState(null);
  const [draftText, setDraftText] = useState("");

  const inputRef = useRef(null);

  useEffect(() => {
    localStorage.setItem("bubbleEntries", JSON.stringify(entries));
  }, [entries]);

  useEffect(() => {
    setEntries(prev =>
      prev.map(e => ({
        ...e,
        tags: Array.from(new Set((e.tags || []).map(t => (t || "").trim()).filter(Boolean))),
        completed: !!e.completed
      }))
    );
  }, []);

  function extractTags(text) {
    return Array.from(new Set(
      (text.match(/#[\w-]+/g) || [])
        .map(t => t.slice(1).trim())
        .filter(Boolean)
    ));
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!input.trim()) return;
    const isTask = input.startsWith("/task") || input.startsWith("-") || input.startsWith("\t");
    const text = isTask ? input.replace(/^(\t|\-|\/task)\s*/, "") : input;
    const tags = extractTags(text);
    const item = {
      id: Date.now(),
      type: isTask ? "task" : "note",
      text,
      tags,
      createdAt: new Date().toISOString(),
      completed: false,
      completedAt: null
    };
    setEntries(prev => [item, ...prev]);
    setInput("");
  }

  function toggleTagFilter(tag) {
    setSelectedTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]);
  }

  function startEdit(entry) {
    setEditingId(entry.id);
    setDraftText(entry.text);
  }
  function cancelEdit() {
    setEditingId(null);
    setDraftText("");
  }
  function saveEdit(id) {
    setEntries(prev => prev.map(e =>
      e.id === id ? { ...e, text: draftText, tags: extractTags(draftText) } : e
    ));
    setEditingId(null);
    setDraftText("");
  }
  function deleteEntry(id) {
    setEntries(prev => prev.filter(e => e.id !== id));
  }
  function toggleType(id) {
    setEntries(prev => prev.map(e =>
      e.id === id ? { ...e, type: e.type === "task" ? "note" : "task" } : e
    ));
  }

  function toggleComplete(id) {
    setEntries(prev => prev.map(e => {
      if (e.id !== id) return e;
      const nowCompleted = !e.completed;
      return { ...e, completed: nowCompleted, completedAt: nowCompleted ? new Date().toISOString() : null };
    }));
  }

  const uniqueTags = Array.from(new Set((entries || []).flatMap(e => e.tags || []))).filter(Boolean);

  const byTags = selectedTags.length
    ? entries.filter(e => e.tags.some(tag => selectedTags.includes(tag)))
    : entries;

  const byDate = selectedDate
    ? byTags.filter(e => e.createdAt.slice(0, 10) === selectedDate)
    : byTags;

  const byType = typeFilter === "all"
    ? byDate
    : byDate.filter(e => (typeFilter === "notes" ? e.type === "note" : e.type === "task"));

  const byStatus = statusFilter === "all"
    ? byType
    : byType.filter(e => e.type !== "task" ? true : (statusFilter === "completed" ? e.completed : !e.completed));

  let view = [...byStatus];

  if (sortByTag) {
    view.sort((a, b) => (a.tags[0] || "").localeCompare(b.tags[0] || ""));
  } else if (statusSort !== "none") {
    const weight = (e) => {
      if (e.type !== "task") return 1;
      return statusSort === "incompleteFirst" ? (e.completed ? 2 : 0) : (e.completed ? 0 : 2);
    };
    view.sort((a, b) => weight(a) - weight(b));
  }

  return (
    <div className="container">
      <h1 className="title">Noted</h1>

      <form onSubmit={handleSubmit} className="toolbar">
        <textarea
          ref={inputRef}
          className="textarea"
          placeholder="Type a note. Start with /task, - or press Tab to make a task. Use #tag. Shift+Enter=new line, Enter=save."
          value={input}
          onChange={e => setInput(e.target.value)}
          rows={3}
          onKeyDown={e => {
            if (e.key === "Enter" && e.shiftKey) return;
            if (e.key === "Enter") { e.preventDefault(); handleSubmit(e); }
            if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); setInput(prev => "\t" + prev); }
          }}
        />
        <button className="btn primary" type="submit">Add</button>
      </form>

      <div className="hint">
        Tip: Click tag chips to filter. Use the date picker to view a single day. Toggle "Sort: Tag" to group by tag.
      </div>

      <div className="filters">
        {uniqueTags.map(tag => (
          <button
            key={tag}
            onClick={() => toggleTagFilter(tag)}
            className={"chip " + (selectedTags.includes(tag) ? "active" : "")}
            title={"Filter by #" + tag}
          >
            #{tag}
          </button>
        ))}

        <button onClick={() => setSortByTag(prev => !prev)} className="btn">
          {sortByTag ? "Sort: Tag Up" : "Sort: None"}
        </button>

        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="date"
        />
        {selectedDate && (
          <button onClick={() => setSelectedDate("")} className="btn">Clear Date</button>
        )}

        <div style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
          <button className={"btn " + (typeFilter === "all" ? "active" : "")} onClick={() => setTypeFilter("all")}>All</button>
          <button className={"btn " + (typeFilter === "notes" ? "active" : "")} onClick={() => setTypeFilter("notes")}>Notes</button>
          <button className={"btn " + (typeFilter === "tasks" ? "active" : "")} onClick={() => setTypeFilter("tasks")}>Tasks</button>
        </div>
      </div>

      <div className="statusbar">
        <span className="hint" style={{ margin: 0 }}>Tasks:</span>
        <button className={"btn " + (statusFilter === "all" ? "active" : "")} onClick={() => setStatusFilter("all")}>All</button>
        <button className={"btn " + (statusFilter === "incomplete" ? "active" : "")} onClick={() => setStatusFilter("incomplete")}>Incomplete</button>
        <button className={"btn " + (statusFilter === "completed" ? "active" : "")} onClick={() => setStatusFilter("completed")}>Completed</button>

        <span className="hint" style={{ marginLeft: 16, marginRight: 4 }}>Order:</span>
        <button className={"btn " + (statusSort === "incompleteFirst" ? "active" : "")} onClick={() => setStatusSort("incompleteFirst")}>Incomplete first</button>
        <button className={"btn " + (statusSort === "completedFirst" ? "active" : "")} onClick={() => setStatusSort("completedFirst")}>Completed first</button>
        <button className={"btn " + (statusSort === "none" ? "active" : "")} onClick={() => setStatusSort("none")}>No status sort</button>
      </div>

      <div className="list">
        {view.map(entry => (
          <div key={entry.id} className={"card " + (entry.type === "task" ? "task" : "note")}>
            <div className="row">
              {entry.type === "task" && (
                <input
                  type="checkbox"
                  className="checkbox"
                  checked={!!entry.completed}
                  onChange={() => toggleComplete(entry.id)}
                  title="Mark complete"
                />
              )}
              <div className="timestamp">
                {new Date(entry.createdAt).toLocaleString()}
                {entry.completed && entry.completedAt && (
                  <span className="doneLabel">(done {new Date(entry.completedAt).toLocaleString()})</span>
                )}
              </div>
            </div>

            {editingId === entry.id ? (
              <>
                <textarea
                  className="entry"
                  value={draftText}
                  onChange={e => setDraftText(e.target.value)}
                  rows={(draftText.match(/\n/g) || []).length + 1}
                  onKeyDown={e => {
                    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                      e.preventDefault(); saveEdit(entry.id);
                    }
                  }}
                />
                <div className="tags">
                  {extractTags(draftText).map(tag => (
                    <span key={tag} className="tag">#{tag}</span>
                  ))}
                </div>
                <div style={{ display:'flex', gap:8, marginTop:8, flexWrap:'wrap' }}>
                  <button className="btn primary" onClick={() => saveEdit(entry.id)}>Save</button>
                  <button className="btn" onClick={cancelEdit}>Cancel</button>
                  <button className="btn" onClick={() => toggleType(entry.id)}>
                    Convert to {entry.type === "task" ? "Note" : "Task"}
                  </button>
                  <button className="btn" onClick={() => deleteEntry(entry.id)}>Delete</button>
                </div>
              </>
            ) : (
              <>
                <textarea
                  className={"entry " + (entry.completed ? "strike" : "")}
                  value={entry.text}
                  readOnly
                  rows={(entry.text.match(/\n/g) || []).length + 1}
                />
                {entry.tags.length > 0 && (
                  <div className="tags">
                    {entry.tags.map(tag => (
                      <span key={tag} className="tag">#{tag}</span>
                    ))}
                  </div>
                )}
                <div style={{ display:'flex', gap:8, marginTop:8, flexWrap:'wrap' }}>
                  <button className="btn" onClick={() => startEdit(entry)}>Edit</button>
                  <button className="btn" onClick={() => toggleType(entry.id)}>
                    Convert to {entry.type === "task" ? "Note" : "Task"}
                  </button>
                  <button className="btn" onClick={() => deleteEntry(entry.id)}>Delete</button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
