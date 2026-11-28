# Ask Sreehitha

An interactive portfolio for Sreehitha Gangula. Ask about her projects, look at the passages behind each answer, and follow the citations to the source code.

[Open the live portfolio](https://sreehithag97.github.io/ask-sreehitha/)

## Architecture

- **Interface** · A responsive chat UI with keyboard-accessible controls and a source inspector.
- **Retrieval** · The shared JavaScript engine ranks the curated portfolio records by matching question terms against titles and keywords. Answers use the selected passages verbatim and include the terms that matched.
- **Backend** · A Node.js HTTP server provides the chat interface, a health check, and a validated JSON endpoint. The GitHub Pages preview uses the same retrieval engine in the browser.

## Run and test

Requires Node.js 22 or later. There are no package installs or API keys.

```sh
node --test
node server.mjs
```

Open `http://localhost:3000`. To call the backend directly, run:

```sh
curl -X POST http://localhost:3000/api/ask \
  -H 'Content-Type: application/json' \
  -d '{"question":"How does the assistant work?"}'
```

Edit `knowledge.mjs` to update the portfolio records. The engine uses a lightweight lexically ranked index and answers each turn independently. The browser preview does not send questions to a service.
