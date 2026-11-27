type SentenceTileBuilderProps = {
  tiles: string[];
  selectedTileIndices: number[];
  onSelectionChange: (selectedTileIndices: number[]) => void;
  disabled?: boolean;
  marginTop?: "mt-4" | "mt-5";
};

export function getSentenceTileIndices(tiles: string[], sentence: string | null | undefined) {
  const answer = typeof sentence === "string" ? sentence : "";
  if (!answer) return [];

  const selected: number[] = [];
  const used = new Set<number>();
  const failedStates = new Set<string>();

  function findTiles(offset: number): boolean {
    if (offset === answer.length) return true;

    const stateKey = `${offset}:${Array.from(used).sort((a, b) => a - b).join(",")}`;
    if (failedStates.has(stateKey)) return false;

    const candidates = tiles
      .map((tile, index) => ({ tile, index }))
      .filter(({ tile, index }) =>
        !used.has(index) &&
        answer.startsWith(tile, offset) &&
        (offset + tile.length === answer.length || answer[offset + tile.length] === " "),
      )
      .sort((left, right) => right.tile.length - left.tile.length);

    for (const candidate of candidates) {
      used.add(candidate.index);
      selected.push(candidate.index);
      const nextOffset = offset + candidate.tile.length + (offset + candidate.tile.length < answer.length ? 1 : 0);
      if (findTiles(nextOffset)) return true;
      selected.pop();
      used.delete(candidate.index);
    }

    failedStates.add(stateKey);
    return false;
  }

  return findTiles(0) ? selected : [];
}

export default function SentenceTileBuilder({
  tiles,
  selectedTileIndices,
  onSelectionChange,
  disabled = false,
  marginTop = "mt-4",
}: SentenceTileBuilderProps) {
  function addTile(tileIndex: number) {
    if (disabled || selectedTileIndices.includes(tileIndex)) return;
    onSelectionChange([...selectedTileIndices, tileIndex]);
  }

  function removeTile(tileIndex: number) {
    if (disabled) return;
    onSelectionChange(selectedTileIndices.filter((selectedIndex) => selectedIndex !== tileIndex));
  }

  function clearSentence() {
    if (disabled) return;
    onSelectionChange([]);
  }

  return (
    <div className={`${marginTop} space-y-4 rounded-xl bg-amber-50/80 p-4`}>
      <p className="text-xs font-bold uppercase tracking-wide text-amber-900">Words and phrases to use</p>
      <p className="text-sm text-slate-600">Click or tap each word to build your sentence. Click a placed word to remove it.</p>
      <div
        aria-label="Your sentence"
        aria-live="polite"
        className="flex min-h-14 flex-wrap items-center gap-2 rounded-lg border border-dashed border-amber-300 bg-white p-3"
      >
        {selectedTileIndices.length ? selectedTileIndices.map((tileIndex) => (
          <button
            aria-label={`Remove ${tiles[tileIndex]} from your sentence`}
            className="rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-sm font-medium text-blue-900 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={disabled}
            key={tileIndex}
            onClick={() => removeTile(tileIndex)}
            type="button"
          >
            {tiles[tileIndex]} <span aria-hidden="true">×</span>
          </button>
        )) : (
          <span className="text-sm text-slate-400">Your sentence will appear here</span>
        )}
      </div>
      <div aria-label="Available word tiles" className="flex flex-wrap gap-2">
        {tiles.map((tile, tileIndex) => (
          <button
            aria-label={`Add ${tile} to your sentence`}
            className="rounded-md border border-amber-200 bg-white px-2.5 py-1 text-sm text-slate-700 transition hover:border-amber-400 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-40"
            disabled={disabled || selectedTileIndices.includes(tileIndex)}
            key={`${tile}-${tileIndex}`}
            onClick={() => addTile(tileIndex)}
            type="button"
          >
            {tile}
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-slate-500">{selectedTileIndices.length} of {tiles.length} tiles used</p>
        <button
          className="text-xs font-semibold text-slate-600 underline decoration-slate-300 underline-offset-2 hover:text-slate-900 disabled:opacity-40"
          disabled={disabled || selectedTileIndices.length === 0}
          onClick={clearSentence}
          type="button"
        >
          Clear sentence
        </button>
      </div>
    </div>
  );
}
