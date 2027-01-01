# Week 3 / 02 — Multi-Conversation React Chat UI

Run the [Week 3 app](../README.md) in `map` mode. The initial record uses `crypto.randomUUID()` in a lazy state initializer. **New Chat** creates another stable UUID and empty transcript; a request never generates a new ID. React state holds an active ID and local records `{id,title,messages}`.

Select a chat to restore its local transcript. The first successful user prompt becomes its title. Sending captures the originating ID and routes replies back to that record. New Chat, switching, clear and sending are disabled while a request is pending. Errors stay separate from messages; the failed prompt remains editable and no fake assistant turn is appended. Empty/whitespace messages cannot be sent. A retry after initialization failure is available.

The request contract stays `{conversationId,prompt}` → `{conversationId,response}` at `/api/tutor/chat`. IDs and replies are checked before display. **Clear selected chat** calls the Map-only DELETE endpoint before clearing the corresponding UI transcript. Other chats remain intact.

Refresh discards browser-only chat records in Map mode. Server RAM survives browser refresh but old IDs are no longer in the UI; server restart clears RAM. Database mode is a separate Assignment 03 extension: lists/history are fetched from MongoDB and restored after refresh. UI state, server storage and model context are distinct; only messages included in a model invocation give the model context.

Browser tests (`tests/browser.js`) verify at least five scenarios: stable IDs, distinct New Chat, isolated context, switching/restoration, pending controls, 502 display without assistant append, clear, refresh loss and mobile layout. Sanitized requests, results and screenshots are in `evidence/browser/`; screenshots are labeled as model fixtures. No live semantic-model claim is made.
