"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import Header from "@/components/Header";

type ListRow = { id: string; name: string; items: { done: boolean }[] };

export default function ListsPage() {
  const [supabase] = useState(() => createClient());
  const [lists, setLists] = useState<ListRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("lists")
      .select("id, name, items(done)")
      .order("created_at", { ascending: true });
    if (error) {
      setError("Could not load your lists. Refresh the page to try again.");
    } else {
      setLists((data ?? []) as ListRow[]);
    }
  }, [supabase]);

  useEffect(() => {
    load();
  }, [load]);

  async function createList(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const name = newName.trim();
    if (!name) {
      setError("Give the list a name before adding it.");
      return;
    }
    const { data, error } = await supabase.from("lists").insert({ name }).select("id, name").single();
    if (error || !data) {
      setError("Could not create the list. Try again.");
      return;
    }
    setLists((prev) => [...(prev ?? []), { id: data.id, name: data.name, items: [] }]);
    setNewName("");
  }

  async function renameList(id: string) {
    setError(null);
    const name = editName.trim();
    if (!name) {
      setError("A list needs a name.");
      return;
    }
    const { error } = await supabase.from("lists").update({ name }).eq("id", id);
    if (error) {
      setError("Could not rename the list. Try again.");
      return;
    }
    setLists((prev) => (prev ?? []).map((l) => (l.id === id ? { ...l, name } : l)));
    setEditingId(null);
  }

  async function deleteList(id: string) {
    setError(null);
    const { error } = await supabase.from("lists").delete().eq("id", id);
    if (error) {
      setError("Could not delete the list. Try again.");
      return;
    }
    setLists((prev) => (prev ?? []).filter((l) => l.id !== id));
    setDeletingId(null);
  }

  return (
    <>
      <Header />
      <main className="shell">
        <h1>Your lists</h1>

        <form onSubmit={createList} className="inline-form" noValidate>
          <label className="sr-only" htmlFor="new-list">
            New list name
          </label>
          <input
            id="new-list"
            placeholder="New list name, like Groceries"
            value={newName}
            maxLength={100}
            onChange={(e) => setNewName(e.target.value)}
          />
          <button className="btn btn-primary" type="submit">
            Add list
          </button>
        </form>

        {error && (
          <p role="alert" className="msg msg-error">
            {error}
          </p>
        )}

        {lists === null && !error && <p className="muted">Loading your lists</p>}

        {lists && lists.length === 0 && (
          <p className="empty">You have no lists yet. Name one above to get started.</p>
        )}

        <ul className="rows">
          {lists?.map((list) => {
            const open = list.items.filter((i) => !i.done).length;
            const isEditing = editingId === list.id;
            const isDeleting = deletingId === list.id;
            return (
              <li key={list.id} className="row">
                {isEditing ? (
                  <form
                    className="inline-form grow"
                    onSubmit={(e) => {
                      e.preventDefault();
                      renameList(list.id);
                    }}
                  >
                    <label className="sr-only" htmlFor={`rename-${list.id}`}>
                      List name
                    </label>
                    <input
                      id={`rename-${list.id}`}
                      autoFocus
                      value={editName}
                      maxLength={100}
                      onChange={(e) => setEditName(e.target.value)}
                      onKeyDown={(e) => e.key === "Escape" && setEditingId(null)}
                    />
                    <button className="btn btn-primary" type="submit">
                      Save name
                    </button>
                    <button className="btn btn-ghost" type="button" onClick={() => setEditingId(null)}>
                      Cancel
                    </button>
                  </form>
                ) : isDeleting ? (
                  <div className="confirm grow" role="alertdialog" aria-label={`Delete ${list.name}?`}>
                    <p>
                      Delete <strong>{list.name}</strong> and its {list.items.length}{" "}
                      {list.items.length === 1 ? "item" : "items"}? This cannot be undone.
                    </p>
                    <div className="actions">
                      <button className="btn btn-danger" onClick={() => deleteList(list.id)}>
                        Delete list
                      </button>
                      <button className="btn btn-ghost" onClick={() => setDeletingId(null)}>
                        Keep list
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <Link href={`/lists/${list.id}`} className="row-main">
                      <span className="row-title">{list.name}</span>
                      <span className="count">{open} open</span>
                    </Link>
                    <div className="actions">
                      <button
                        className="btn btn-ghost"
                        onClick={() => {
                          setEditingId(list.id);
                          setEditName(list.name);
                          setDeletingId(null);
                        }}
                        aria-label={`Rename ${list.name}`}
                      >
                        Rename
                      </button>
                      <button
                        className="btn btn-ghost"
                        onClick={() => {
                          setDeletingId(list.id);
                          setEditingId(null);
                        }}
                        aria-label={`Delete ${list.name}`}
                      >
                        Delete
                      </button>
                    </div>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      </main>
    </>
  );
}
