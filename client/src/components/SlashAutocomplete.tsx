import { getCommands, findCommands, type SlashCommand } from '../utils/SlashCommands';

interface Props {
  text: string;
  onSelect: (command: SlashCommand) => void;
}

export default function SlashAutocomplete({ text, onSelect }: Props) {
  const commands = text.startsWith('/') ? findCommands(text) : [];

  if (commands.length === 0 || commands.length === getCommands().length && text !== '/') {
    return null;
  }

  return (
    <div className="slash-autocomplete">
      <div className="slash-autocomplete-header">Commands</div>
      {commands.map((cmd) => (
        <button
          key={cmd.command}
          className="slash-autocomplete-item"
          onClick={() => onSelect(cmd)}
          onMouseDown={(e) => e.preventDefault()}
        >
          <span className="slash-autocomplete-icon">{cmd.icon}</span>
          <div className="slash-autocomplete-info">
            <span className="slash-autocomplete-command">{cmd.command}</span>
            <span className="slash-autocomplete-desc">{cmd.description}</span>
          </div>
        </button>
      ))}
    </div>
  );
}
