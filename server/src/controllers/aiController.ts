import { Response } from 'express';
import OpenAI from 'openai';
import { Message } from '../models/Message';
import { AuthRequest } from '../middleware/auth';

const AI_MODEL = process.env.AI_MODEL || 'gpt-4o-mini';
const AI_API_KEY = process.env.AI_API_KEY || '';
const AI_BASE_URL = process.env.AI_BASE_URL || 'https://api.openai.com/v1';

const SYSTEM_PROMPT = `You are FlowChat AI, a helpful assistant integrated into a team chat app.
You can help with:
- Answering questions and explaining concepts
- Writing and debugging code
- Summarizing conversations
- Creative writing and brainstorming
- Technical advice and best practices

Keep responses concise and friendly. Use markdown for formatting when helpful.
When asked about code, provide working examples with explanations.
When summarizing messages, be brief and highlight key points.

You have access to the recent conversation history in the channel. Use it to provide context-aware answers.`;

function getOpenAI(): OpenAI {
  return new OpenAI({
    apiKey: AI_API_KEY,
    baseURL: AI_BASE_URL,
  });
}

export async function aiChat(req: AuthRequest, res: Response) {
  try {
    const { message, channelId, history } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }

    // Gather channel context (last 20 messages) if channelId provided
    let channelContext = '';
    if (channelId) {
      const recentMessages = await Message.find({ channel: channelId })
        .sort({ createdAt: -1 })
        .limit(20)
        .populate('sender', 'name')
        .lean();

      if (recentMessages.length > 0) {
        const contextLines = recentMessages
          .reverse()
          .map((m: any) => `[${m.sender?.name || 'Unknown'}]: ${m.content}`)
          .join('\n');
        channelContext = `\n\nRecent channel messages:\n${contextLines}`;
      }
    }

    // Build messages array for the API
    const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      {
        role: 'system',
        content: SYSTEM_PROMPT + channelContext,
      },
      // Include conversation history if provided
      ...(history || []).slice(-10).map((h: any) => ({
        role: h.role as 'user' | 'assistant',
        content: h.content,
      })),
      {
        role: 'user',
        content: message,
      },
    ];

    const openai = getOpenAI();

    // Set up SSE streaming
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');

    const stream = await openai.chat.completions.create({
      model: AI_MODEL,
      messages,
      stream: true,
      temperature: 0.7,
      max_tokens: 2048,
    });

    let fullResponse = '';

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || '';
      if (content) {
        fullResponse += content;
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }

    // Send the complete response as a final event
    res.write(`data: ${JSON.stringify({ done: true, fullResponse })}\n\n`);
    res.end();
  } catch (error: any) {
    console.error('AI chat error:', error);

    // If headers already sent, try to send error via SSE
    if (res.headersSent) {
      res.write(`data: ${JSON.stringify({ error: error.message || 'AI request failed' })}\n\n`);
      res.end();
    } else {
      res.status(500).json({ error: error.message || 'AI request failed' });
    }
  }
}

// Non-streaming version for simple use cases
export async function aiChatSimple(req: AuthRequest, res: Response) {
  try {
    const { message, systemPrompt } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const openai = getOpenAI();
    const completion = await openai.chat.completions.create({
      model: AI_MODEL,
      messages: [
        { role: 'system', content: systemPrompt || SYSTEM_PROMPT },
        { role: 'user', content: message },
      ],
      temperature: 0.7,
      max_tokens: 1024,
    });

    const reply = completion.choices[0]?.message?.content || 'No response generated';
    res.json({ response: reply });
  } catch (error: any) {
    console.error('AI chat simple error:', error);
    res.status(500).json({ error: error.message || 'AI request failed' });
  }
}
