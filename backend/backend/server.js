const express = require('express');
const cors = require('cors');
const app = express();
const port = 5000;

app.use(cors());
app.use(express.json());

let ideas = [
    { id: 1, text: "Solar powered trash cans that compact waste", tags: ["environment", "tech"], votes: 15 },
    { id: 2, text: "AI-powered traffic light system", tags: ["tech", "transport"], votes: 8 },
    { id: 3, text: "Community composting network", tags: ["environment", "community"], votes: 12 }
];
let nextId = 4;

app.get('/ideas', (req, res) => {
    res.json(ideas);
});

app.post('/ideas', (req, res) => {
    const { text, tags } = req.body;
    const newIdea = { id: nextId++, text, tags, votes: 0 };
    ideas.push(newIdea);
    res.status(201).json(newIdea);
});

app.post('/vote/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const idea = ideas.find(i => i.id === id);
    if (idea) {
        idea.votes++;
        res.status(200).json(idea);
    } else {
        res.status(404).json({ error: 'Idea not found' });
    }
});

app.get('/summary', (req, res) => {
    const themes = {};
    ideas.forEach(idea => {
        idea.tags.forEach(tag => {
            if (!themes[tag]) themes[tag] = { count: 0, ideas: [] };
            themes[tag].count++;
            themes[tag].ideas.push(idea.text);
        });
    });

    const summaries = Object.keys(themes).map(theme => ({
        theme,
        count: themes[theme].count,
        summary: `Ideas related to ${theme} with ${themes[theme].count} submissions.`,
        keywords: [theme]
    }));

    res.json(summaries);
});

app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});