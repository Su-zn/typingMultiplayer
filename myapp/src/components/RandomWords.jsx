import React, { useState, useEffect } from 'react';
import { generate } from 'random-words';


function RandomWords({ userInput, onComplete, restartKey, onStatsChange, onMaxLengthChange, competitionText }) {
  const [words, setWords] = useState('')

  useEffect(() => {
    // Use competition text if provided, otherwise generate random
    if (competitionText) {
      setWords(competitionText);
    } else {
      const showingWords = generate(20);
      const wordsString = showingWords.join(' ');
      setWords(wordsString);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restartKey, competitionText]);

  // Inform parent (App) of the current text length so it can cap typing
  useEffect(() => {
    if (onMaxLengthChange) {
      onMaxLengthChange(words.length);
    }
  }, [words, onMaxLengthChange]);

  // When user has typed all characters, notify parent (App) to stop timer
  useEffect(() => {
    if (!words) return;
    if (userInput.length >= words.length) {
      onComplete && onComplete();
    }
  }, [userInput, words, onComplete]);

  // Compute live stats: accuracy, errors, words typed, correct words, chars
  useEffect(() => {
    if (!onStatsChange) return;
    if (!words) {
      onStatsChange({
        accuracy: 100,
        errors: 0,
        wordsTyped: 0,
        correctWords: 0,
        totalChars: 0,
        correctChars: 0,
      });
      return;
    }

    const totalTyped = userInput.length;
    if (totalTyped === 0) {
      onStatsChange({
        accuracy: 100,
        errors: 0,
        wordsTyped: 0,
        correctWords: 0,
        totalChars: 0,
        correctChars: 0,
      });
      return;
    }

    const compareLen = Math.min(totalTyped, words.length);
    let errors = 0;
    for (let i = 0; i < compareLen; i++) {
      if (userInput[i] !== words[i]) errors++;
    }
    const correct = compareLen - errors;
    const accuracy = Math.max(0, Math.round((correct / Math.max(compareLen, 1)) * 100));

    // Word-based stats: only count fully completed words (ending with a space)
    const hasTrailingSpace = /\s$/.test(userInput);
    const trimmed = userInput.trim();
    let typedWordsArr = trimmed ? trimmed.split(/\s+/) : [];

    // If the last word is not followed by a space, treat it as "in progress" and don't count it yet
    if (!hasTrailingSpace && typedWordsArr.length > 0) {
      typedWordsArr = typedWordsArr.slice(0, -1);
    }

    const targetWords = words.split(' ');
    let correctWords = 0;
    typedWordsArr.forEach((tw, idx) => {
      if (tw && tw === (targetWords[idx] || '')) correctWords++;
    });

    onStatsChange({
      accuracy,
      errors,
      wordsTyped: typedWordsArr.length,
      correctWords,
      totalChars: compareLen,
      correctChars: correct,
    });
  }, [userInput, words, onStatsChange]);

  // Single-layer render: keep whole words on the same line (no mid-word breaks)
  // and mark only the actual error position (including space errors)
  const renderCombined = () => {
    if (!words) return null;

    const spans = [];
    const wordList = words.split(' ');

    const typedLen = userInput.length;
    let globalIndex = 0;   // index in the full base text
    let caretPlaced = false;

    const makeCaret = (key) => (
      <span
        key={key}
        style={{
          display: 'inline-block',
          width: '0px',
          height: '1.2em',
          borderLeft: '2px solid #fbbf24',
          marginLeft: '0.02em',
          verticalAlign: 'bottom',
        }}
      />
    );

    wordList.forEach((word, wIndex) => {
      const wordCharSpans = [];

      for (let i = 0; i < word.length; i++) {
        const baseChar = word[i];
        const typedChar = globalIndex < typedLen ? userInput[globalIndex] : undefined;

        let color = 'rgba(148, 163, 184, 0.35)'; // ghost slate for untyped
        let textDecoration = 'none';

        if (typedChar !== undefined) {
          if (typedChar === baseChar) {
            // correct character
            color = '#facc15';
          } else {
            // mismatch
            color = '#ef4444';
            if (typedChar === ' ') {
              textDecoration = 'underline';
            }
          }
        }

        // caret just before the character at the current typed length
        if (!caretPlaced && globalIndex === typedLen) {
          wordCharSpans.push(makeCaret(`caret-${globalIndex}`));
          caretPlaced = true;
        }

        wordCharSpans.push(
          <span
            key={`c-${globalIndex}`}
            style={{
              display: 'inline-block',
              color,
              padding: '0 0.05em',
              textDecoration,
            }}
          >
            {baseChar}
          </span>
        );

        globalIndex += 1;
      }

      // Wrap the whole word in a no-break container so it doesn't split across lines
      spans.push(
        <span
          key={`word-${wIndex}`}
          style={{
            display: 'inline-block',
            whiteSpace: 'nowrap',
          }}
        >
          {wordCharSpans}
        </span>
      );

      // Add a space between words (this is also part of the original text)
      if (wIndex < wordList.length - 1) {
        const baseChar = ' ';
        const typedChar = globalIndex < typedLen ? userInput[globalIndex] : undefined;

        let color = 'rgba(148, 163, 184, 0.35)';
        let textDecoration = 'none';

        if (typedChar !== undefined) {
          if (typedChar === baseChar) {
            // correct space
            color = '#facc15';
          } else {
            // wrong space between words: underline only this space
            color = '#ef4444';
            textDecoration = 'underline';
          }
        }

        if (!caretPlaced && globalIndex === typedLen) {
          spans.push(makeCaret(`caret-${globalIndex}`));
          caretPlaced = true;
        }

        spans.push(
          <span
            key={`space-${globalIndex}`}
            style={{
              display: 'inline-block',
              color,
              padding: '0 0.05em',
              textDecoration,
            }}
          >
            {baseChar}
          </span>
        );

        globalIndex += 1;
      }
    });

    // If the caret wasn't placed yet and there is still text left, show it at the end
    if (!caretPlaced && typedLen <= words.length) {
      spans.push(makeCaret('caret-end'));
    }

    return spans;
  };


  return (
    <div className="w-full max-w-4xl px-0 mt-8">
      <div className="bg-slate-900/50 border border-slate-800 p-6 md:p-10 rounded-xl shadow-sm backdrop-blur-sm">
        <p
          className="text-lg md:text-2xl leading-relaxed font-mono select-none"
          style={{ whiteSpace: 'pre-wrap', wordWrap: 'break-word' }}
        >
          {renderCombined()}
        </p>
      </div>
    </div>
  )
}

export default RandomWords