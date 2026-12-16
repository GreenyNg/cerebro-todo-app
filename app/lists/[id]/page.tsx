"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase";
import Header from "@/components/Header";

type Item = { id: string; text: string; done: boolean; created_at: string };
type Filter = "all" | "open" | "done";

export default function ListPage() {
  const params = useParams<{ id: string }>();
  const listId = params.id;
  const [supabase] = useState(() => createClient());

  const [name, setName] = useState<string | null>(null);
  const [items, setItems] = useState<Item[] | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newText, setNewText] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const load = useCallback(async () => {
    // Row level security means another user's list simply comes back empty.
    const { data: list, error: listError } = await supabase
      .from("lists")
      .select("id, name")
      .eq("id", listId)
      .maybeSingle();
    if (listError || !list) {
      setNotFound(true);
      return;
    }
    setName(list.name);
    const { data, error } = await supabase
      .from("items")
      .select("id, text, done, created_at")
      .eq("list_id", listId)
      .order("created_at", { ascending: true });
    if (error) {
      setError("Could not load this list. Refresh the page to try again.");
    } else {
      setItems((data ?? []) as Item[]);
    }
  }, [supabase, listId]);

  useEffect(() => {
    load();
  }, [load]);

  async function addItem(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const text = newText.trim();
    if (!text) {
      setError("Type what needs doing before adding it.");
      return;
    }
    const { data, error } = await supabase
      .from("items")
      .insert({ list_id: listId, text })
      .select("id, text, done, created_at")
      .single();
    if (error || !data) {
      setError("Could not add the item. Try again.");
      return;
    }
    setItems((prev) => [...(prev ?? []), data as Item]);
    setNewText("");
  }

  async function toggle(item: Item) {
    setError(null);
    const done = !item.done;
    const { error } = await supabase.from("items").update({ done }).eq("id", item.id);
    if (error) {
      setError("Could not update the item. Try again.");
      return;
    }
    setItems((prev) => (prev ?? []).map((i) => (i.id === item.id ? { ...i, done } : i)));
  }

  async function saveEdit(id: string) {
    setError(null);
    const text = editText.trim();
    if (!text) {
      setError("An item cannot be empty. Delete it instead.");
      return;
    }
    const { error } = await supabase.from("items").update({ text }).eq("id", id);
    if (error) {
      setError("Could not save the change. Try again.");
      return;
    }
    setItems((prev) => (prev ?? []).map((i) => (i.id === id ? { ...i, text } : i)));
    setEditingId(null);
  }

  async function remove(id: string) {
    setError(null);
    const { error } = await supabase.from("items").delete().eq("id", id);
    if (error) {
      setError("Could not delete the item. Try again.");
      return;
    }
    setItems((prev) => (prev ?? []).filter((i) => i.id !== id));
  }

  async function clearCompleted() {
    setError(null);
    const { error } = await supabase.from("items").delete().eq("list_id", listId).eq("done", true);
    if (error) {
      setError("Could not clear completed items. Try again.");
      return;
    }
    setItems((prev) => (prev ?? []).filter((i) => !i.done));
  }

  if (notFound) {
    return (
      <>
        <Header />
        <main className="shell">
          <h1>List not found</h1>
          <p className="muted">This list does not exist, or it belongs to another account.</p>
          <p>
            <Link href="/lists">Back to your lists</Link>
          </p>
        </main>
      </>
    );
  }

  const openCount = (items ?? []).filter((i) => !i.done).length;
  const doneCount = (items ?? []).length - openCount;
  const visible = (items ?? [])
    .filter((i) => (filter === "all" ? true : filter === "open" ? !i.done : i.done))
    .slice()
    .sort((a, b) => Number(a.done) - Number(b.done));

  return (
    <>
      <Header />
      <main className="shell">
        <p className="crumb">
          <Link href="/lists">All lists</Link>
        </p>
        <h1>{name ?? "Loading"}</h1>
        {items && (
          <p className="muted" aria-live="polite">
            {openCount} open, {doneCount} done
          </p>
        )}

        <form onSubmit={addItem} className="inline-form" noValidate>
          <label className="sr-only" htmlFor="new-item">
            New item
          </label>
          <input
            id="new-item"
            placeholder="Add an item"
            value={newText}
            maxLength={300}
            onChange={(e) => setNewText(e.target.value)}
          />
          <button className="btn btn-primary" type="submit">
            Add item
          </button>
        </form>

        {error && (
          <p role="alert" className="msg msg-error">
            {error}
          </p>
        )}

        {items && items.length > 0 && (
          <div className="toolbar">
            <div className="seg" role="group" aria-label="Filter items">
              {(["all", "open", "done"] as Filter[]).map((f) => (
                <button
                  key={f}
                  className={filter === f ? "seg-btn on" : "seg-btn"}
                  aria-pressed={filter === f}
                  onClick={() => setFilter(f)}
                >
                  {f === "all" ? "All" : f === "open" ? "Open" : "Done"}
                </button>
              ))}
            </div>
            {doneCount > 0 && (
              <button className="btn btn-ghost" onClick={clearCompleted}>
                Clear completed
              </button>
            )}
          </div>
        )}

        {items === null && !error && <p className="muted">Loading items</p>}
        {items && items.length === 0 && <p className="empty">This list is empty. Add your first item above.</p>}
        {items && items.length > 0 && visible.length === 0 && <p className="empty">Nothing in this view.</p>}

        <ul className="rows">
          {visible.map((item) => (
            <li key={item.id} className={item.done ? "row item is-done" : "row item"}>
              <label className="tick">
                <input
                  type="checkbox"
                  checked={item.done}
                  onChange={() => toggle(item)}
                  aria-label={`${item.text}: mark as ${item.done ? "not done" : "done"}`}
                />
                <span className="tick-box" aria-hidden="true" />
              </label>

              {editingId === item.id ? (
                <form
                  className="inline-form grow"
                  onSubmit={(e) => {
                    e.preventDefault();
                    saveEdit(item.id);
                  }}
                >
                  <label className="sr-only" htmlFor={`edit-${item.id}`}>
                    Item text
                  </label>
                  <input
                    id={`edit-${item.id}`}
                    autoFocus
                    value={editText}
                    maxLength={300}
                    onChange={(e) => setEditText(e.target.value)}
                    onKeyDown={(e) => e.key === "Escape" && setEditingId(null)}
                  />
                  <button className="btn btn-primary" type="submit">
                    Save
                  </button>
                  <button className="btn btn-ghost" type="button" onClick={() => setEditingId(null)}>
                    Cancel
                  </button>
                </form>
              ) : (
                <>
                  <span className="item-text grow">{item.text}</span>
                  <div className="actions">
                    <button
                      className="btn btn-ghost"
                      aria-label={`Edit ${item.text}`}
                      onClick={() => {
                        setEditingId(item.id);
                        setEditText(item.text);
                      }}
                    >
                      Edit
                    </button>
                    <button className="btn btn-ghost" aria-label={`Delete ${item.text}`} onClick={() => remove(item.id)}>
                      Delete
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
