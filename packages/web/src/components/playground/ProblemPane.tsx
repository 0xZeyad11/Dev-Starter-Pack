import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ChevronDown, ChevronRight, ExternalLink, Lightbulb } from 'lucide-react';
import type {
  LearnerNote,
  PatternDocumentation,
  PublicChallenge,
  SupportedLanguage,
} from '@dp/shared';
import { NotesEditor } from '../notes/NotesEditor';
import { Badge } from '../ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { UmlClassDiagram } from '../uml/UmlClassDiagram';

export function ProblemPane({
  challenge,
  pattern,
  note,
  language = 'typescript',
}: {
  challenge: PublicChallenge;
  pattern: PatternDocumentation | null;
  note: LearnerNote;
  language?: SupportedLanguage;
}) {
  const [revealedHints, setRevealedHints] = useState(0);
  const [showTakeaway, setShowTakeaway] = useState(false);

  const expectedFiles =
    language === 'cpp' && challenge.cpp
      ? challenge.cpp.expectedStructure
      : challenge.expectedStructure;

  return (
    <Tabs defaultValue="problem" className="flex h-full flex-col bg-[#111113]">
      <TabsList>
        <TabsTrigger value="problem">Problem</TabsTrigger>
        <TabsTrigger value="pattern">Pattern Ref</TabsTrigger>
        <TabsTrigger value="notes">Notes</TabsTrigger>
      </TabsList>

      <TabsContent value="problem" className="space-y-4 p-4 text-xs leading-relaxed">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-sm font-semibold text-zinc-100">{challenge.title}</h1>
            <Badge variant="info" className="capitalize">
              {challenge.difficulty}
            </Badge>
            <Badge variant="secondary" className="capitalize">
              {challenge.mode}
            </Badge>
          </div>
          <p className="mt-2 whitespace-pre-line text-zinc-300">{challenge.description}</p>
        </div>

        <div className="space-y-1.5">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Learning Objectives
          </h2>
          <ul className="list-disc space-y-1 pl-4 text-zinc-300">
            {challenge.learningObjectives.map((obj, idx) => (
              <li key={idx}>{obj}</li>
            ))}
          </ul>
        </div>

        <div className="space-y-1.5">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Requirements
          </h2>
          <ul className="list-disc space-y-1 pl-4 text-zinc-200">
            {challenge.requirements.map((req, idx) => (
              <li key={idx}>{req}</li>
            ))}
          </ul>
        </div>

        <div className="space-y-1.5">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Constraints
          </h2>
          <ul className="list-disc space-y-1 pl-4 text-zinc-400">
            {challenge.constraints.map((c, idx) => (
              <li key={idx}>{c}</li>
            ))}
          </ul>
        </div>

        <div className="space-y-1.5">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Workspace Files ({language === 'cpp' ? 'C++20' : 'TypeScript'})
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {expectedFiles.map((filePath) => (
              <span
                key={filePath}
                className="rounded border border-[#27272a] bg-[#09090b] px-2 py-0.5 font-mono text-[11px] text-zinc-300"
              >
                {filePath}
              </span>
            ))}
          </div>
          <p className="text-[11px] text-zinc-500">
            Follow the exact file paths and method signatures defined in the starter files for your
            selected language.
          </p>
        </div>

        {/* Progressive Hints */}
        <div className="rounded border border-[#27272a] bg-[#09090b] p-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-medium text-amber-300">
              <Lightbulb className="h-3.5 w-3.5" />
              Progressive Hints ({revealedHints}/{challenge.hints.length})
            </span>
            {revealedHints < challenge.hints.length && (
              <button
                type="button"
                onClick={() => setRevealedHints((n) => Math.min(n + 1, challenge.hints.length))}
                className="text-[11px] text-blue-400 hover:underline cursor-pointer"
              >
                Reveal next hint
              </button>
            )}
          </div>
          {revealedHints > 0 && (
            <div className="mt-2.5 space-y-2 border-t border-[#27272a] pt-2">
              {challenge.hints.slice(0, revealedHints).map((hint) => (
                <div key={hint.level} className="rounded bg-[#111113] p-2">
                  <div className="font-medium text-zinc-200">
                    Hint {hint.level}: {hint.title}
                  </div>
                  <p className="mt-1 text-zinc-400">{hint.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pattern Comparison Exercise */}
        <div className="rounded border border-[#27272a] bg-[#09090b] p-3">
          <div className="font-medium text-zinc-200">{challenge.patternComparison.title}</div>
          <p className="mt-1 text-zinc-400">{challenge.patternComparison.prompt}</p>
          <button
            type="button"
            onClick={() => setShowTakeaway((v) => !v)}
            className="mt-2 inline-flex items-center gap-1 text-[11px] text-blue-400 hover:underline cursor-pointer"
          >
            {showTakeaway ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
            {showTakeaway ? 'Hide engineering takeaway' : 'Reveal engineering takeaway'}
          </button>
          {showTakeaway && (
            <p className="mt-1.5 rounded bg-[#111113] p-2 text-zinc-300">
              {challenge.patternComparison.takeaway}
            </p>
          )}
        </div>
      </TabsContent>

      <TabsContent value="pattern" className="space-y-4 p-4 text-xs leading-relaxed">
        {pattern ? (
          <>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-blue-400" />
                <span className="text-sm font-semibold text-zinc-100">{pattern.name}</span>
              </div>
              <Link
                to={`/patterns/${pattern.id}`}
                className="inline-flex items-center gap-1 text-[11px] text-blue-400 hover:underline"
              >
                Full guide <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
            <p className="text-zinc-300">{pattern.intent}</p>
            <UmlClassDiagram diagram={pattern.umlDiagram} />
            <div>
              <h3 className="mb-1 text-[11px] font-semibold uppercase text-zinc-400">
                Participants
              </h3>
              <ul className="space-y-1 text-zinc-300">
                {pattern.participants.map((p) => (
                  <li key={p.name}>
                    <span className="font-mono text-blue-300">{p.name}</span>: {p.role}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="mb-1 text-[11px] font-semibold uppercase text-zinc-400">
                Common Mistakes to Avoid
              </h3>
              <ul className="list-disc space-y-1 pl-4 text-zinc-400">
                {pattern.commonMistakes.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            </div>
          </>
        ) : (
          <div className="text-zinc-500">Pattern reference unavailable.</div>
        )}
      </TabsContent>

      <TabsContent value="notes" className="p-4">
        <NotesEditor
          targetType="challenge"
          targetId={challenge.id}
          initialContent={note.content}
          initialUpdatedAt={note.updatedAt}
        />
      </TabsContent>
    </Tabs>
  );
}
