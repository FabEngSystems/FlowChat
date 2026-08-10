import { Response } from 'express';
import { Bot } from '../models/Bot';
import { Message } from '../models/Message';
import { AuthRequest } from '../middleware/auth';
import { getIO } from '../socket';

// ========== CRUD ==========

export async function createBot(req: AuthRequest, res: Response) {
  try {
    const { name, avatar, description, triggers, responses, channel, cooldown } = req.body;
    if (!name || !triggers?.length || !responses?.length) {
      return res.status(400).json({ error: 'Name, triggers, and responses are required' });
    }

    const bot = new Bot({
      name, avatar, description, triggers, responses,
      channel: channel || null,
      createdBy: req.userId,
      cooldown: cooldown || 5,
    });
    await bot.save();
    res.status(201).json(bot);
  } catch (error) {
    console.error('Create bot error:', error);
    res.status(500).json({ error: 'Failed to create bot' });
  }
}

export async function getBots(req: AuthRequest, res: Response) {
  try {
    const bots = await Bot.find({ createdBy: req.userId })
      .populate('channel', 'name')
      .sort({ createdAt: -1 });
    res.json(bots);
  } catch (error) {
    console.error('Get bots error:', error);
    res.status(500).json({ error: 'Failed to fetch bots' });
  }
}

export async function updateBot(req: AuthRequest, res: Response) {
  try {
    const updates: any = {};
    const { name, avatar, description, triggers, responses, channel, active, cooldown } = req.body;
    if (name !== undefined) updates.name = name;
    if (avatar !== undefined) updates.avatar = avatar;
    if (description !== undefined) updates.description = description;
    if (triggers !== undefined) updates.triggers = triggers;
    if (responses !== undefined) updates.responses = responses;
    if (channel !== undefined) updates.channel = channel;
    if (active !== undefined) updates.active = active;
    if (cooldown !== undefined) updates.cooldown = cooldown;
    updates.updatedAt = new Date();

    const bot = await Bot.findOneAndUpdate(
      { _id: req.params.id, createdBy: req.userId },
      updates,
      { new: true }
    );
    if (!bot) return res.status(404).json({ error: 'Bot not found' });
    res.json(bot);
  } catch (error) {
    console.error('Update bot error:', error);
    res.status(500).json({ error: 'Failed to update bot' });
  }
}

export async function deleteBot(req: AuthRequest, res: Response) {
  try {
    const bot = await Bot.findOneAndDelete({ _id: req.params.id, createdBy: req.userId });
    if (!bot) return res.status(404).json({ error: 'Bot not found' });
    res.json({ message: 'Bot deleted' });
  } catch (error) {
    console.error('Delete bot error:', error);
    res.status(500).json({ error: 'Failed to delete bot' });
  }
}

// ========== AUTO-RESPONSE ENGINE ==========

export async function triggerBotCheck(req: AuthRequest, res: Response) {
  try {
    const { channelId, content, userName } = req.body;
    if (!channelId || !content) {
      return res.status(400).json({ error: 'Channel and content required' });
    }

    const senderName = userName || 'User';

    // Find active bots for this channel or global bots
    const bots = await Bot.find({
      active: true,
      $or: [{ channel: channelId }, { channel: { $exists: false } }, { channel: null }],
    });

    const responses: string[] = [];

    for (const bot of bots) {
      // Check cooldown
      if (bot.lastTriggered) {
        const elapsed = (Date.now() - bot.lastTriggered.getTime()) / 1000;
        if (elapsed < bot.cooldown) continue;
      }

      let matched = false;
      for (const trigger of bot.triggers) {
        switch (trigger.type) {
          case 'keyword':
            if (content.toLowerCase().includes(trigger.pattern.toLowerCase())) matched = true;
            break;
          case 'command':
            if (content.trim().startsWith(trigger.pattern)) matched = true;
            break;
          case 'regex':
            if (new RegExp(trigger.pattern, 'i').test(content)) matched = true;
            break;
        }
        if (matched) break;
      }

      if (!matched) continue;

      bot.lastTriggered = new Date();
      await bot.save();

      for (const response of bot.responses) {
        if (response.type === 'text') {
          // Format response with dynamic values
          let formatted = response.content
            .replace(/{user}/g, senderName)
            .replace(/{bot}/g, bot.name)
            .replace(/{time}/g, new Date().toLocaleTimeString());

          const msg = new Message({
            channel: channelId,
            sender: req.userId,
            content: formatted,
            attachments: [],
          });
          await msg.save();

          const populated = await Message.findById(msg._id)
            .populate('sender', 'name avatar');

          const io = getIO();
          io.to(`channel:${channelId}`).emit('message:new', populated);
          responses.push(formatted);
        }
      }
    }

    res.json({ matched: responses.length > 0, responses });
  } catch (error) {
    console.error('Bot check error:', error);
    res.status(500).json({ error: 'Failed to process bot' });
  }
}
