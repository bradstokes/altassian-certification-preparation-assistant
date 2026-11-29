# Architecture and data boundaries

```text
GitHub public repository (curriculum, skills, templates; no learner data)
     │
     ├── Learner A → own private ChatGPT plugin → own authorised Google Sheet
     ├── Learner B → own private ChatGPT plugin → own authorised Google Sheet
     └── Learner C → own private ChatGPT plugin → optional versioned local exports
```

A **skills-only plugin** is instructional source, not a server. It does not independently host databases, manage OAuth sessions, enforce timers, synchronise GitHub and ChatGPT or retain hidden mock question banks between disconnected chats. The ChatGPT host must provide access to available connectors in each conversation, and the user must authorise writes.

For enterprise-grade shared installation and fully dependable exam state, build a separately hosted authenticated MCP service with per-user tenancy, an encrypted token store, access checks and protected question-bank storage. That is **out of scope** for this self-service starter kit.

Source releases are manually versioned; publishing a GitHub commit does not install/update a plugin. Publishing a new plugin release does not retroactively modify colleagues' independent forks.
