export interface SlashCommand {
  command: string;
  label: string;
  description: string;
  usage: string;
  icon: string;
  execute: (args: string) => {
    type: 'text' | 'gif' | 'poll' | 'code' | 'remind';
    content: string;
    data?: any;
  };
}

const commands: SlashCommand[] = [
  {
    command: '/gif',
    label: '/gif',
    description: 'Search and send a GIF',
    usage: '/gif <search term>',
    icon: '🎬',
    execute: (args: string) => ({
      type: 'gif',
      content: args.trim(),
      data: { search: args.trim() },
    }),
  },
  {
    command: '/poll',
    label: '/poll',
    description: 'Create a poll',
    usage: '/poll <question> | <option1> | <option2> [| <option3> ...]',
    icon: '📊',
    execute: (args: string) => {
      const parts = args.split('|').map((s) => s.trim()).filter(Boolean);
      const question = parts[0] || 'Untitled Poll';
      const options = parts.slice(1);
      return {
        type: 'poll',
        content: question,
        data: { question, options: options.length >= 2 ? options : ['Yes', 'No'] },
      };
    },
  },
  {
    command: '/code',
    label: '/code',
    description: 'Send a code block',
    usage: '/code <language>',
    icon: '</>',
    execute: (args: string) => ({
      type: 'code',
      content: args.trim() || 'plaintext',
      data: { language: args.trim() || 'plaintext' },
    }),
  },
  {
    command: '/remind',
    label: '/remind',
    description: 'Set a reminder',
    usage: '/remind <Nmin|Nh> <message>',
    icon: '⏰',
    execute: (args: string) => {
      const match = args.match(/^(\d+)\s*(min|m|h)\s+(.+)/i);
      if (match) {
        const value = parseInt(match[1]);
        const unit = match[2].toLowerCase();
        const message = match[3].trim();
        const minutes = unit === 'h' ? value * 60 : value;
        return {
          type: 'remind',
          content: message,
          data: { message, minutes, delay: minutes * 60 * 1000 },
        };
      }
      return {
        type: 'remind',
        content: args.trim(),
        data: { message: args.trim(), minutes: 5, delay: 5 * 60 * 1000 },
      };
    },
  },
  {
    command: '/help',
    label: '/help',
    description: 'Show available slash commands',
    usage: '/help',
    icon: '❓',
    execute: () => ({
      type: 'text',
      content: commands.map((c) =>
        `**${c.command}** — ${c.description}\n   ${c.usage}`
      ).join('\n'),
    }),
  },
];

export function getCommands(): SlashCommand[] {
  return commands;
}

export function findCommands(query: string): SlashCommand[] {
  if (!query.startsWith('/')) return [];
  const search = query.toLowerCase();
  return commands.filter((c) => c.command.startsWith(search));
}

export function parseCommand(text: string): { command: SlashCommand | null; args: string } {
  const match = text.match(/^\/(\w+)\s*(.*)/s);
  if (!match) return { command: null, args: '' };
  const cmdName = `/${match[1].toLowerCase()}`;
  const args = match[2];
  const command = commands.find((c) => c.command === cmdName) || null;
  return { command, args };
}

export function parsePollArgs(text: string): { question: string; options: string[] } | null {
  const parts = text.split('|').map((s) => s.trim()).filter(Boolean);
  if (parts.length < 3) return null;
  return { question: parts[0], options: parts.slice(1) };
}
