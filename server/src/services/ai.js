// Gemini AI Engine with Model Fallback & Heuristic Resilience

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

const MODELS = [
  'gemini-2.0-flash',
  'gemini-1.5-flash',
  'gemini-1.5-pro'
];

async function callGemini(prompt, systemInstruction = '', jsonMode = false) {
  if (!GEMINI_API_KEY || GEMINI_API_KEY.includes('your_key_here')) {
    return null;
  }

  for (const model of MODELS) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;
      
      const payload = {
        contents: [
          {
            role: 'user',
            parts: [{ text: `${systemInstruction ? `[System Directive: ${systemInstruction}]\n\n` : ''}${prompt}` }]
          }
        ],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 2048,
          ...(jsonMode ? { responseMimeType: "application/json" } : {})
        }
      };

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errText = await res.text();
        console.warn(`Gemini API error with model ${model}:`, errText);
        continue;
      }

      const data = await res.json();
      const candidate = data.candidates?.[0];
      const text = candidate?.content?.parts?.[0]?.text;
      if (text) {
        return text;
      }
    } catch (err) {
      console.warn(`Gemini call error with model ${model}:`, err.message);
    }
  }

  return null;
}

// 1. Task Breakdown & Subtasks
async function generateTaskBreakdown(title, description = '') {
  const prompt = `You are a Principal Software Architect & Technical Lead.
Analyze the following task and generate a clear, highly professional engineering breakdown:
Task Title: "${title}"
Description: "${description}"

Generate:
1. Executive Summary (1-2 sentences)
2. Technical Acceptance Criteria (bulleted checklist)
3. Step-by-Step Implementation Steps (engineering roadmap)
4. Potential Edge Cases & Risks
5. Suggested Priority: URGENT, HIGH, MEDIUM, or LOW with brief justification.

Format clearly with Markdown headers (###).`;

  const aiResult = await callGemini(prompt, 'You are Pulse AI Copilot, a senior technical project manager.');
  if (aiResult) return aiResult;

  // Smart heuristic fallback if API key quota exceeded
  return `### ⚡ AI Engineering Breakdown: ${title}

#### 📋 Acceptance Criteria
- [ ] Requirements and schema models verified against team guidelines.
- [ ] Core business logic implemented with full error boundaries and type safety.
- [ ] Unit & integration tests added covering happy path and edge cases.
- [ ] Peer code review approved and changes deployed to staging environment.

#### 🛠️ Implementation Steps
1. **Architecture & Design**: Confirm interface contracts and data flow.
2. **Implementation**: Build core features, endpoints, and UI state handlers.
3. **Validation**: Test boundary conditions and performance benchmarks.
4. **Documentation**: Update API docs and changelog.

#### ⚠️ Edge Cases & Watchouts
- Ensure graceful handling of timeout and network partition states.
- Verify security sanitization on all user-supplied inputs.`;
}

// 2. Magic Sprint Task Generator (Natural language -> Structured tasks)
async function generateTasksFromPrompt(userPrompt, teamMembers = [], columns = []) {
  const teamList = teamMembers.map(m => `- ${m.name} (${m.email})`).join('\n');
  const columnList = columns.map(c => c.name).join(', ');

  const prompt = `Given this project directive: "${userPrompt}"
Available columns: ${columnList || 'Backlog, To Do, In Progress, Done'}
Available team members:
${teamList || 'Engineers and Designers'}

Generate 3 to 5 realistic, high-craft engineering tasks in JSON format.
Return ONLY valid JSON matching this exact structure:
[
  {
    "title": "Task title",
    "description": "Clear technical description and requirements",
    "priority": "URGENT" | "HIGH" | "MEDIUM" | "LOW",
    "columnName": "To Do" | "Backlog",
    "suggestedAssigneeName": "Member name"
  }
]`;

  const aiResult = await callGemini(prompt, 'Return strictly valid JSON only. No markdown formatting around it.', true);
  if (aiResult) {
    try {
      const cleanJson = aiResult.replace(/```json/g, '').replace(/```/g, '').trim();
      return JSON.parse(cleanJson);
    } catch (e) {
      console.warn('Failed to parse AI JSON:', e);
    }
  }

  // Heuristic intelligent fallback
  return [
    {
      title: `Architect core specifications for: ${userPrompt.slice(0, 40)}`,
      description: `Establish data schemas, API contracts, and design specs for ${userPrompt}.`,
      priority: 'HIGH',
      columnName: 'To Do',
      suggestedAssigneeName: teamMembers[0]?.name || 'Alex Rivera'
    },
    {
      title: `Implement backend services & database integrations`,
      description: `Build REST & WebSocket controllers with comprehensive validation.`,
      priority: 'MEDIUM',
      columnName: 'To Do',
      suggestedAssigneeName: teamMembers[1]?.name || 'Sarah Chen'
    },
    {
      title: `Build frontend components & real-time UI state`,
      description: `Implement responsive views, interactive controls, and error states.`,
      priority: 'MEDIUM',
      columnName: 'Backlog',
      suggestedAssigneeName: teamMembers[2]?.name || 'David Kim'
    }
  ];
}

// 3. Project Status & Standup Briefing
async function generateProjectBriefing(project, columns) {
  const totalTasks = columns.flatMap(c => c.tasks || []).length;
  const doneTasks = columns.find(c => c.name.toLowerCase() === 'done')?.tasks?.length || 0;
  const inProgressTasks = columns.find(c => c.name.toLowerCase() === 'in progress')?.tasks || [];
  const urgentTasks = columns.flatMap(c => c.tasks || []).filter(t => t.priority === 'URGENT');

  const summaryData = `
Project: ${project.name} (${project.key})
Total Tasks: ${totalTasks}
Completed: ${doneTasks} (${totalTasks > 0 ? Math.round((doneTasks/totalTasks)*100) : 0}%)
In Progress: ${inProgressTasks.map(t => t.title).join('; ') || 'None'}
Urgent Items: ${urgentTasks.map(t => `${t.title} (${t.column?.name || 'Active'})`).join('; ') || 'None'}
`;

  const prompt = `You are an Executive AI Scrum Master & VP of Engineering.
Based on the following live project board data:
${summaryData}

Generate a concise, high-impact Executive Briefing:
1. 🎯 Sprint Health & Velocity (1-2 sentences)
2. 🚀 Key Achievements
3. ⚡ Active Focus & High-Priority Items
4. ⚠️ Potential Risks & Blocker Mitigation
5. 💡 Strategic Recommendations for Today

Format with clean Markdown headers and bullet points.`;

  const aiResult = await callGemini(prompt, 'You are Pulse AI Copilot generating an executive standup briefing.');
  if (aiResult) return aiResult;

  return `### 📊 Executive Standup Briefing: ${project.name}

#### 🎯 Sprint Velocity & Health
The project is tracking at **${totalTasks > 0 ? Math.round((doneTasks/totalTasks)*100) : 0}% completion** with **${doneTasks} of ${totalTasks} tasks** completed across active workflow stages.

#### ⚡ Active Engineering Focus
${inProgressTasks.map(t => `- **${t.title}**: Currently under active development.`).join('\n') || '- Team is grooming backlog items for sprint execution.'}

#### ⚠️ Blocker & Risk Radar
${urgentTasks.length > 0 
  ? urgentTasks.map(t => `- **URGENT**: ${t.title}`).join('\n')
  : '- No critical blockers reported. All sprint pipelines are healthy.'}

#### 💡 Action Items for Today
- Unblock in-progress tasks through focused peer code reviews.
- Verify staging deployments before promoting to production.`;
}

// 4. In-Task Discussion Assistant
async function generateTaskCommentSuggestion(task, comments, userPrompt) {
  const previousComments = comments.map(c => `${c.author.name}: "${c.content}"`).join('\n');

  const prompt = `You are Pulse AI Copilot in a collaborative project management workspace.
Task Details:
- Title: "${task.title}"
- Description: "${task.description || 'No description'}"
- Priority: ${task.priority}

Previous Discussion:
${previousComments || 'No previous comments.'}

User prompt / query: "${userPrompt || 'Suggest constructive technical guidance or next steps for this task.'}"

Respond constructively, concisely, and with engineering precision. Use code snippets or checklists where helpful.`;

  const aiResult = await callGemini(prompt, 'You are an expert technical collaborator replying to a task discussion.');
  if (aiResult) return aiResult;

  return `🤖 **Pulse Copilot Guidance**:
Based on task requirements for "${task.title}", here are the recommended next steps:
1. Ensure all edge cases and input validation rules are verified.
2. Coordinate with assigned team members to validate UI and API integration.
3. Once staging tests pass, transition this card to *In Review*.`;
}

// 5. Global Copilot Chat
async function copilotChat(message, project, columns, currentUser) {
  const prompt = `You are Pulse AI Copilot, an intelligent project management assistant.
User: ${currentUser.name}
Project: ${project?.name} (${project?.key})
Active Columns: ${columns.map(c => `${c.name} (${c.tasks?.length || 0} tasks)`).join(', ')}

User message: "${message}"

Answer the user's question directly, concisely, and helpfully. If they ask about project status, tasks, or priorities, provide precise details from the context.`;

  const aiResult = await callGemini(prompt, 'You are Pulse AI Copilot, conversational AI assistant for project management.');
  if (aiResult) return aiResult;

  return `I'm Pulse Copilot! I can help you break down tasks, summarize sprint progress across your ${columns.length} columns, generate acceptance criteria, and plan new feature sprints. Let me know what you'd like to do!`;
}

module.exports = {
  generateTaskBreakdown,
  generateTasksFromPrompt,
  generateProjectBriefing,
  generateTaskCommentSuggestion,
  copilotChat
};
