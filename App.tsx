import { useState, useEffect, useMemo, useRef } from 'react';
import { DotLottieReact } from "@lottiefiles/dotlottie-react";
import svgPaths from "./imports/svg-ox7gclqi1v";
import authorProfile from "./imports/author-avatar.webp";
import authorCurious from "./imports/author-curious.webp";
import authorThoughtful from "./imports/author-thoughtful.webp";
import authorEncouraging from "./imports/author-encouraging.webp";
import authorCelebrating from "./imports/author-celebrating.webp";
import oreillyLogo from "./imports/logo-oreilly.svg";
import sparkleAvatarBase from "./imports/sparkles-avatar-base.json?raw";
import confettiAnimation from "./imports/Confetti-01.lottie?url";
import { Button } from './components/ui/button';
import { Card } from './components/ui/card';
import { Textarea } from './components/ui/textarea';

const isEmbedded = new URLSearchParams(window.location.search).get('embed') === 'true';

const authorPortraits = {
  welcome: authorProfile,
  curious: authorCurious,
  thoughtful: authorThoughtful,
  encouraging: authorEncouraging,
  celebrating: authorCelebrating,
};

type AuthorExpression = keyof typeof authorPortraits;
type InstructionExpression = Exclude<AuthorExpression, 'thoughtful'>;

interface TutorialStep {
  id: number;
  title: string;
  expression: InstructionExpression;
  instruction: string[];
  examples: string[];
  additionalExamples: string[];
  principle: string;
  inputMode: 'disabled' | 'enabled';
  completionMode: 'examples' | 'custom-input';
  requiredExampleCount?: number;
  blockedActionLabel: string;
}

interface LoadingState {
  header: boolean;
  authorAndBubble: boolean;
  chatArea: boolean;
  inputField: boolean;
  complete: boolean;
}

interface Achievement {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  viewed: boolean;
}

interface MessageBlock {
  type: 'paragraph' | 'bullet-list' | 'numbered-list' | 'divider';
  text?: string;
  items?: string[];
}

interface ChatMessage {
  id: string;
  role: 'ai' | 'user';
  content: string;
  blocks?: MessageBlock[];
  isStreaming?: boolean;
}

interface GuideMessage {
  expression: InstructionExpression;
  body: string[];
  actionLabel?: string;
}

interface StepActivity {
  sentExamples: string[];
  sentCustomInput: boolean;
  completed: boolean;
}

type ViewTransitionMode = 'idle' | 'opening' | 'closing';

interface LibraryLesson {
  id: string;
  title: string;
  author: string;
  summary: string;
  duration: string;
  topicLabel: string;
  tags: string[];
  featured?: boolean;
}

function countWords(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function stripHtmlTags(text: string) {
  return text.replace(/<[^>]+>/g, '');
}

function takeWords(text: string, wordCount: number) {
  if (wordCount <= 0) return '';
  const plainText = stripHtmlTags(text);
  const words = plainText.trim().split(/\s+/).filter(Boolean);
  return words.slice(0, wordCount).join(' ');
}

function getBlockWordCount(block: MessageBlock) {
  if (block.type === 'divider') return 0;
  if (block.type === 'paragraph') return countWords(block.text ?? '');
  return (block.items ?? []).reduce((total, item) => total + countWords(stripHtmlTags(item)), 0);
}

function buildPartialBlocks(blocks: MessageBlock[], revealedWordCount: number) {
  let remainingWords = revealedWordCount;

  return blocks.reduce<MessageBlock[]>((partialBlocks, block) => {
    if (block.type === 'divider') {
      partialBlocks.push(block);
      return partialBlocks;
    }

    if (remainingWords <= 0) {
      return partialBlocks;
    }

    if (block.type === 'paragraph') {
      const text = block.text ?? '';
      const blockWords = countWords(text);
      const visibleWords = Math.min(blockWords, remainingWords);
      const partialText = takeWords(text, visibleWords);

      if (partialText) {
        partialBlocks.push({ ...block, text: partialText });
      }

      remainingWords -= visibleWords;
      return partialBlocks;
    }

    const partialItems: string[] = [];

    for (const item of block.items ?? []) {
      if (remainingWords <= 0) break;

      const itemWords = countWords(stripHtmlTags(item));
      const visibleWords = Math.min(itemWords, remainingWords);
      const partialItem = takeWords(item, visibleWords);

      if (partialItem) {
        partialItems.push(partialItem);
      }

      remainingWords -= visibleWords;
    }

    if (partialItems.length > 0) {
      partialBlocks.push({ ...block, items: partialItems });
    }

    return partialBlocks;
  }, []);
}

const tutorialSteps: TutorialStep[] = [
  {
    id: 1,
    title: "Start with a Clear Ask",
    expression: 'curious',
    instruction: [
      "Let’s start with the first rule of using AI: it responds to what you ask, not to what you meant.",
      "For this step, use the two suggested prompts below. I turned off the input field on purpose so you can focus on how a broad request differs from a clearer one."
    ],
    examples: [
      "Give me ideas for a team event.",
      "Give me 5 ideas for a remote end-of-year team event for 20 coworkers."
    ],
    additionalExamples: [],
    principle: "A clearer ask gives the AI a better chance of giving a useful answer."
    ,inputMode: 'disabled',
    completionMode: 'examples',
    requiredExampleCount: 2,
    blockedActionLabel: 'Try both suggested prompts'
  },
  {
    id: 2,
    title: "Give the AI Context",
    expression: 'welcome',
    instruction: [
      "Let’s move to a common use case: writing. If you do not say who the message is for, what product you mean, or what situation you are talking about, the AI has to guess.",
      "Use both suggested prompts and notice what happens when you tell it who the message is for, what the product is, and what situation it should respond to."
    ],
    examples: [
      "Write a launch email.",
      "Write a launch email for a SaaS company introducing a project management tool to small business owners who currently manage work in spreadsheets."
    ],
    additionalExamples: [],
    principle: "Context helps the AI match the response to the real situation."
    ,inputMode: 'disabled',
    completionMode: 'examples',
    requiredExampleCount: 2,
    blockedActionLabel: 'Compare both context prompts'
  },
  {
    id: 3,
    title: "Ask for the Format You Need",
    expression: 'curious',
    instruction: [
      "Let’s build on that by asking not only for the right information, but also for the format you want it in.",
      "Run both prompts below and compare the general response with the one that asks for a specific format you can use right away."
    ],
    examples: [
      "Explain machine learning.",
      "Explain machine learning in 3 bullet points, each with a practical example for a business executive."
    ],
    additionalExamples: [],
    principle: "Format makes the response easier to scan and easier to use."
    ,inputMode: 'disabled',
    completionMode: 'examples',
    requiredExampleCount: 2,
    blockedActionLabel: 'Run both format prompts'
  },
  {
    id: 4,
    title: "Refine the Reply",
    expression: 'encouraging',
    instruction: [
      "Now the input field is open. If the first reply is close but not right, you do not need to start over. You can ask the AI to rewrite it.",
      "Try your own prompt and ask the AI to shorten, rewrite, or change the tone of something. Use a suggested starter or write your own."
    ],
    examples: [
      "Rewrite a status update so it sounds calm and professional.",
      "Rewrite a customer reply so it sounds friendlier and shorter."
    ],
    additionalExamples: [
      "Rewrite this explanation so it is easier for a beginner to understand.",
      "Shorten this message to 3 sentences and keep the main point."
    ],
    principle: "A follow-up prompt helps you improve the reply instead of starting from scratch."
    ,inputMode: 'enabled',
    completionMode: 'custom-input',
    blockedActionLabel: 'Send your own prompt'
  },
  {
    id: 5,
    title: "Use AI for Real Work",
    expression: 'welcome',
    instruction: [
      "Let’s put the pieces together. Ask the AI for something you could actually use at work: a draft, a summary, ideas, or a plan.",
      "Your prompt should say what you want, who it is for, what format you need, and any limits that matter. Then write your own final prompt."
    ],
    examples: [
      "Draft a customer update for a delayed launch in 3 bullets and keep it under 120 words.",
      "Summarize meeting notes into 5 action items with owners and deadlines."
    ],
    additionalExamples: [
      "Create 3 ideas for a social post promoting a webinar for new managers.",
      "Draft a short project update for executives in 4 bullets."
    ],
    principle: "The strongest prompts combine a clear task, context, format, and limits."
    ,inputMode: 'enabled',
    completionMode: 'custom-input',
    blockedActionLabel: 'Send your final prompt'
  }
];

const initialAchievements: Achievement[] = [
  {
    id: 'first-prompt',
    title: 'Asked your first AI question',
    description: 'Sent your first message to the AI',
    completed: false,
    viewed: false
  },
  {
    id: 'practiced-prompting',
    title: 'Compared a broad ask with a clear ask',
    description: 'Completed the first guided comparison',
    completed: false,
    viewed: false
  },
  {
    id: 'generated-image',
    title: 'Added useful context',
    description: 'Completed the context step',
    completed: false,
    viewed: false
  },
  {
    id: 'refined-responses',
    title: 'Asked for a useful format',
    description: 'Completed the formatting step',
    completed: false,
    viewed: false
  },
  {
    id: 'systematic-methods',
    title: 'Refined a reply with your own prompt',
    description: 'Experimented in the open exploration step',
    completed: false,
    viewed: false
  },
  {
    id: 'various-use-cases',
    title: 'Completed Intro to prompting',
    description: 'Finished the guided lesson',
    completed: false,
    viewed: false
  }
];

const libraryLessons: LibraryLesson[] = [
  {
    id: 'intro-to-prompting',
    title: 'Intro to prompting',
    author: 'Miranda Mota',
    summary: 'A guided lesson on writing clearer prompts, refining output, and building stronger prompting habits.',
    duration: '12 min',
    topicLabel: 'Prompting basics',
    tags: ['AI literacy', 'Hands-on'],
    featured: true,
  },
  {
    id: 'evaluating-ai-output',
    title: 'Evaluating AI output',
    author: 'Lena Hart',
    summary: 'Learn how to spot useful responses, weak assumptions, and what to refine next.',
    duration: '9 min',
    topicLabel: 'Evaluation',
    tags: ['Evaluation', 'Critical thinking'],
  },
  {
    id: 'writing-better-instructions',
    title: 'Writing better instructions',
    author: 'Jonah Vale',
    summary: 'Practice turning vague requests into concrete instructions with stronger constraints.',
    duration: '11 min',
    topicLabel: 'Prompt design',
    tags: ['Prompt design', 'Frameworks'],
  },
  {
    id: 'tone-style-control',
    title: 'Controlling tone and style',
    author: 'Priya Sol',
    summary: 'See how tone requests shape AI responses for different audiences and situations.',
    duration: '8 min',
    topicLabel: 'Tone',
    tags: ['Tone', 'Communication'],
  },
  {
    id: 'using-context-well',
    title: 'Using context well',
    author: 'Marco Ellis',
    summary: 'Add background, audience, and goals so AI can generate more relevant output.',
    duration: '10 min',
    topicLabel: 'Context',
    tags: ['Context', 'Relevance'],
  },
  {
    id: 'structured-output',
    title: 'Structured output patterns',
    author: 'Tessa Rowe',
    summary: 'Request tables, bullets, summaries, and action items in the format you actually need.',
    duration: '7 min',
    topicLabel: 'Formatting',
    tags: ['Formatting', 'Usability'],
  },
];

// Skeleton Components
function HeaderSkeleton() {
  return (
    <div className="fixed top-0 left-0 right-0 z-60">
      <div className="flex items-center justify-between px-4 py-3 max-[480px]:relative max-[480px]:px-4 max-[480px]:py-5">
        <div className="flex flex-col gap-2 max-[480px]:hidden">
          <div className="skeleton animate-shimmer" style={{ width: '400px', height: '36px' }} />
          <div className="flex items-center gap-2">
            <div className="skeleton animate-shimmer" style={{ width: '120px', height: '24px' }} />
            <div className="skeleton animate-shimmer" style={{ width: '80px', height: '24px' }} />
          </div>
        </div>
        <div className="hidden items-center gap-4 max-[480px]:flex">
          {!isEmbedded && <div className="skeleton animate-shimmer rounded-full w-12 h-12" />}
          <div className="skeleton animate-shimmer rounded-full w-24 h-24" />
        </div>
        <div className="flex items-center gap-4 max-[480px]:hidden">
          <div className="skeleton animate-shimmer rounded-full w-10 h-10" />
          <div className="skeleton animate-shimmer rounded-full w-10 h-10" />
          <div className="skeleton animate-shimmer rounded-full w-10 h-10" />
          <div className="skeleton animate-shimmer rounded-full w-10 h-10" />
        </div>
        <div className="hidden max-[480px]:absolute max-[480px]:right-4 max-[480px]:top-5 max-[480px]:block">
          <div className="skeleton animate-shimmer rounded-full w-12 h-12" />
        </div>
      </div>
    </div>
  );
}

function ChatAreaSkeleton() {
  return (
    <div className="max-w-[500px] mx-auto">
      <div className="min-h-[400px] p-4 mb-6">
        <div className="flex items-center justify-center h-full">
          <div className="flex flex-col items-center gap-4 text-center max-w-md">
            <div className="skeleton animate-shimmer w-12 h-12 rounded-full" />
            <div className="skeleton animate-shimmer w-80 h-4" />
          </div>
        </div>
      </div>
      
      <div className="space-y-3 mb-6">
        <div className="skeleton animate-shimmer rounded-2xl p-4" style={{ height: '80px' }} />
        <div className="skeleton animate-shimmer rounded-2xl p-4" style={{ height: '80px' }} />
      </div>
    </div>
  );
}

function InputFieldSkeleton() {
  return (
    <div className="mx-auto max-w-[920px] space-y-2">
      <div className="skeleton animate-shimmer rounded-[24px]" style={{ height: '40px' }} />
      <div className="flex items-center justify-center gap-2">
        <div className="skeleton animate-shimmer" style={{ width: '80px', height: '16px' }} />
        <div className="skeleton animate-shimmer" style={{ width: '60px', height: '16px' }} />
        <div className="skeleton animate-shimmer" style={{ width: '100px', height: '16px' }} />
      </div>
    </div>
  );
}

function AuthorBadge({
  expression,
  onClick,
  buttonRef,
  isNudging = false,
  showPulse = false,
}: {
  expression: AuthorExpression;
  onClick: () => void;
  buttonRef?: React.RefObject<HTMLButtonElement | null>;
  isNudging?: boolean;
  showPulse?: boolean;
}) {
  return (
    <div className="relative h-24 w-24 shrink-0">
      {showPulse && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-[-6px] rounded-full border-[3px] app-accent-pulse-ring animate-author-avatar-pulse-ring"
        />
      )}
      <button
        ref={buttonRef}
        type="button"
        onClick={onClick}
        className={`pointer-events-auto relative h-24 w-24 cursor-pointer rounded-full bg-white transition-transform duration-150 hover:scale-[1.02] active:scale-[0.96] ${isNudging ? 'animate-author-avatar-nudge' : ''}`}
      >
        <div className="app-accent-ring absolute inset-0 rounded-full border-[3px]" />
        {/* Blend only the portraits so the white button doesn't show through mid-fade. */}
        <div className="absolute inset-[2px] isolate overflow-hidden rounded-full">
          {Object.entries(authorPortraits).map(([name, src]) => (
            <img
              key={name}
              src={src}
              alt={name === expression ? 'Author profile' : ''}
              className={`absolute inset-0 h-full w-full object-cover mix-blend-plus-lighter transition-opacity duration-[180ms] ease-in-out motion-reduce:transition-none ${name === expression ? 'opacity-100' : 'opacity-0'}`}
              draggable={false}
            />
          ))}
        </div>
      </button>
    </div>
  );
}

interface SpeechBubbleProps {
  instruction: string[];
  onNext: () => void;
  onClose: () => void;
  currentStep: number;
  totalSteps: number;
  actionLabel?: string;
  canAdvance: boolean;
  blockedActionLabel?: string;
  isLoading?: boolean;
  anchorRef: React.RefObject<HTMLElement | null>;
  actionMode?: 'advance' | 'dismiss';
}

function useAnchoredPopoverPosition(
  anchorRef: React.RefObject<HTMLElement | null>,
  options: { width: number; maxWidth: number; topOffset: number; leftOffset?: number; edgePadding?: number; arrowHalfWidth?: number; autoWidth?: boolean }
) {
  const {
    width: initialWidth,
    maxWidth,
    topOffset,
    leftOffset = 0,
    edgePadding = 24,
    arrowHalfWidth = 38.5,
    autoWidth = false,
  } = options;
  const [position, setPosition] = useState({ left: edgePadding, top: 160, width: initialWidth, arrowLeft: initialWidth / 2 });

  useEffect(() => {
    const updatePosition = () => {
      const anchor = anchorRef.current;
      if (!anchor) return;

      const rect = anchor.getBoundingClientRect();
      if (autoWidth) {
        setPosition({
          left: rect.left + rect.width / 2 + leftOffset,
          top: rect.bottom + topOffset,
          width: 0,
          arrowLeft: 0,
        });
        return;
      }

      const width = Math.min(maxWidth, window.innerWidth - edgePadding * 2);
      const left = Math.max(
        edgePadding,
        Math.min(rect.left + rect.width / 2 - width / 2 + leftOffset, window.innerWidth - width - edgePadding)
      );
      const top = rect.bottom + topOffset;
      const anchorCenterX = rect.left + rect.width / 2;
      const arrowLeft = Math.max(arrowHalfWidth, Math.min(anchorCenterX - left, width - arrowHalfWidth));

      setPosition({ left, top, width, arrowLeft });
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    return () => window.removeEventListener('resize', updatePosition);
  }, [anchorRef, initialWidth, maxWidth, topOffset, leftOffset, edgePadding, arrowHalfWidth, autoWidth]);

  return position;
}

function NotchedPopoverShell({
  position,
  zIndex,
  children,
  className = "",
  notchSide = "top",
  autoWidth = false,
}: {
  position: { left: number; top: number; width: number; arrowLeft: number };
  zIndex: number;
  children: React.ReactNode;
  className?: string;
  notchSide?: "top" | "bottom";
  autoWidth?: boolean;
}) {
  return (
    <div
      className={`pointer-events-none fixed ${autoWidth ? "w-max" : ""}`}
      style={{
        left: position.left,
        top: position.top,
        width: autoWidth ? "max-content" : position.width,
        zIndex,
        transform: autoWidth ? 'translateX(-50%)' : undefined,
      }}
    >
      <div
        className="animate-popover-enter"
        style={{
          transformOrigin: autoWidth
            ? `50% ${notchSide === "top" ? "0px" : "100%"}`
            : `${position.arrowLeft}px ${notchSide === "top" ? "0px" : "100%"}`,
        }}
      >
        <div
          className={`absolute h-[18px] w-[77px] ${notchSide === "top" ? "top-[-10px]" : "bottom-[-10px]"}`}
          style={autoWidth ? { left: '50%', transform: 'translateX(-50%)' } : { left: position.arrowLeft - 38.5 }}
        >
          {notchSide === "top" ? (
            <svg className="h-full w-full" fill="none" viewBox="0 0 77 18">
              <path
                d="M21.7 18L34.1 4.2C36.4 1.7 40.6 1.7 42.9 4.2L55.3 18Z"
                fill="white"
              />
              <path
                d="M21.7 18L34.1 4.2C36.4 1.7 40.6 1.7 42.9 4.2L55.3 18"
                stroke="#cfd3df"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1"
              />
            </svg>
          ) : (
            <svg className="h-full w-full" fill="none" viewBox="0 0 77 18">
              <path
                d="M21.7 0L34.1 13.8C36.4 16.3 40.6 16.3 42.9 13.8L55.3 0Z"
                fill="white"
              />
              <path
                d="M21.7 0L34.1 13.8C36.4 16.3 40.6 16.3 42.9 13.8L55.3 0"
                stroke="#cfd3df"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1"
              />
            </svg>
          )}
        </div>
        <div
          className={`pointer-events-auto relative rounded-[24px] border border-[#cfd3df] bg-white p-4 shadow-[0_14px_32px_rgba(48,47,42,0.08)] ${autoWidth ? "w-max" : ""} ${className}`}
          style={isEmbedded && notchSide === 'top' ? { maxHeight: `calc(100dvh - ${position.top + 16}px)`, overflowY: 'auto' } : undefined}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

function SpeechBubble({ instruction, onNext, onClose, currentStep, totalSteps, actionLabel, canAdvance, blockedActionLabel, isLoading = false, anchorRef, actionMode = 'advance' }: SpeechBubbleProps) {
  const popoverWidth = isLoading ? 0 : 300;
  const resolvedActionLabel =
    actionMode === 'dismiss'
      ? currentStep === totalSteps ? 'Ok' : 'Got it'
      : actionLabel ?? (currentStep === 1 ? 'Get Started!' : currentStep < totalSteps ? 'Next' : 'Complete Tutorial');
  const position = useAnchoredPopoverPosition(anchorRef, {
    width: popoverWidth,
    maxWidth: popoverWidth,
    edgePadding: isEmbedded ? 12 : 24,
    topOffset: 18,
    leftOffset: isLoading ? 0 : -42 + 150,
    autoWidth: isLoading,
  });

  return (
    <NotchedPopoverShell position={position} zIndex={140} autoWidth={isLoading}>
        {!isLoading && (
          <button 
            onClick={onClose}
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full text-[#302f2a] transition-colors hover:bg-[#f4f4f7]"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24">
              <path d={svgPaths.p3fd9e500} fill="#302F2A" />
            </svg>
          </button>
        )}
        {isLoading ? (
          <div className="flex items-center gap-3">
            <div className="h-4 w-4 rounded-full bg-[#e7e8ef] animate-thinking-dot" />
            <div className="h-4 w-4 rounded-full bg-[#e7e8ef] animate-thinking-dot" style={{ animationDelay: '0.14s' }} />
            <div className="h-4 w-4 rounded-full bg-[#e7e8ef] animate-thinking-dot" style={{ animationDelay: '0.28s' }} />
          </div>
        ) : (
          <>
            <div className={isEmbedded ? 'space-y-4 pr-9' : 'space-y-7 pr-12'}>
              {instruction.map((paragraph) => (
                <p key={paragraph} className="text-[16px] font-medium leading-[1.42] tracking-[-0.02em] text-[#302f2a]">
                  {paragraph}
                </p>
              ))}
            </div>
            <div className={`flex items-center justify-end gap-3 ${isEmbedded ? 'mt-5' : 'mt-8'}`}>
              <Button
                onClick={actionMode === 'dismiss' ? onClose : onNext}
                disabled={actionMode === 'advance' && !canAdvance}
                className="h-10 cursor-pointer rounded-xl bg-[#302f2a] px-5 text-[14px] font-medium text-white shadow-[0_4px_12px_rgba(48,47,42,0.18)] hover:bg-[#54595E] active:bg-[#302f2a] disabled:bg-[#c7c8d1] disabled:text-white disabled:shadow-none"
              >
                {resolvedActionLabel}
              </Button>
            </div>
            {actionMode === 'advance' && !canAdvance && blockedActionLabel && (
              <p className="mt-3 text-right text-[13px] font-medium tracking-[-0.01em] text-[#8a8a96]">
                {blockedActionLabel}
              </p>
            )}
          </>
        )}
    </NotchedPopoverShell>
  );
}

function AvatarLogo() {
  const getAppAccentRgb = () => {
    if (typeof window === 'undefined') return [142, 34, 167] as const;

    const tokenValue = getComputedStyle(document.documentElement)
      .getPropertyValue('--app-accent-rgb')
      .trim();

    const parts = tokenValue
      .split(/\s+/)
      .map((value) => Number.parseInt(value, 10))
      .filter((value) => Number.isFinite(value));

    if (parts.length >= 3) {
      return [parts[0], parts[1], parts[2]] as const;
    }

    return [142, 34, 167] as const;
  };

  const mixTowardWhite = (rgb: readonly [number, number, number], amount: number) =>
    rgb.map((channel) => Math.round(channel + (255 - channel) * amount)) as [number, number, number];

  const toLottieColor = (rgb: readonly [number, number, number]) =>
    rgb.map((channel) => Number((channel / 255).toFixed(4)));

  const themedSparkleAvatarData = useMemo(() => {
    const baseAccent = getAppAccentRgb();
    const mediumAccent = mixTowardWhite(baseAccent, 0.24);
    const softAccent = mixTowardWhite(baseAccent, 0.46);
    const animation = JSON.parse(sparkleAvatarBase);

    animation.layers[0].shapes[0].it[1].c.k = toLottieColor(baseAccent);
    animation.layers[1].shapes[0].it[1].c.k = toLottieColor(mediumAccent);
    animation.layers[2].shapes[0].it[1].c.k = toLottieColor(softAccent);

    return JSON.stringify(animation);
  }, []);

  return (
    <div className="relative flex h-full w-full flex-shrink-0 items-center justify-center overflow-hidden rounded-full">
      <DotLottieReact
        data={themedSparkleAvatarData}
        autoplay
        loop
        speed={0.5}
        className="pointer-events-none relative z-[1] h-full w-full scale-[0.72]"
        renderConfig={{ autoResize: true, devicePixelRatio: 2 }}
        layout={{ fit: "cover", align: [0.5, 0.5] }}
      />
    </div>
  );
}

interface ConversationProps {
  messages: ChatMessage[];
  showWelcomeBesideGuide: boolean;
  scrollContainerRef: React.RefObject<HTMLDivElement | null>;
  inputFieldRef: React.RefObject<HTMLDivElement>;
  suggestedExamples: string[];
  onExampleClick: (example: string) => void;
  dismissedPrompts: Set<string>;
  isAwaitingResponse: boolean;
  areSuggestionsDisabled: boolean;
  autoScrollEnabled: boolean;
  autoScrollActivityRef: React.RefObject<boolean>;
  onGenerationVisibilityChange: (isVisible: boolean) => void;
}

function Conversation({
  messages,
  showWelcomeBesideGuide,
  scrollContainerRef,
  inputFieldRef,
  suggestedExamples,
  onExampleClick,
  dismissedPrompts,
  isAwaitingResponse,
  areSuggestionsDisabled,
  autoScrollEnabled,
  autoScrollActivityRef,
  onGenerationVisibilityChange,
}: ConversationProps) {
  const getAppAccentRgb = () => {
    if (typeof window === 'undefined') {
      return [142, 34, 167] as const;
    }

    const tokenValue = getComputedStyle(document.documentElement)
      .getPropertyValue('--app-accent-rgb')
      .trim();

    const parts = tokenValue
      .split(/\s+/)
      .map((value) => Number.parseInt(value, 10))
      .filter((value) => Number.isFinite(value));

    if (parts.length >= 3) {
      return [parts[0], parts[1], parts[2]] as const;
    }

    return [142, 34, 167] as const;
  };

  const mixTowardWhite = (rgb: readonly [number, number, number], amount: number) =>
    rgb.map((channel) => Math.round(channel + (255 - channel) * amount)) as [number, number, number];

  const toLottieColor = (rgb: readonly [number, number, number]) =>
    rgb.map((channel) => Number((channel / 255).toFixed(4)));

  const themedSparkleLoadingData = useMemo(() => {
    const baseAccent = getAppAccentRgb();
    const mediumAccent = mixTowardWhite(baseAccent, 0.24);
    const softAccent = mixTowardWhite(baseAccent, 0.46);
    const animation = JSON.parse(sparkleAvatarBase);

    animation.layers[0].shapes[0].it[1].c.k = toLottieColor(baseAccent);
    animation.layers[1].shapes[0].it[1].c.k = toLottieColor(mediumAccent);
    animation.layers[2].shapes[0].it[1].c.k = toLottieColor(softAccent);

    return JSON.stringify(animation);
  }, []);

  const revealClearance = 72;
  const messageRefs = useRef<(HTMLDivElement | null)[]>([]);
  const suggestionsRef = useRef<HTMLDivElement | null>(null);
  const loadingPlaceholderRef = useRef<HTMLDivElement | null>(null);
  const visibleExamples = useMemo(
    () => suggestedExamples.filter((example) => !dismissedPrompts.has(example)),
    [suggestedExamples, dismissedPrompts]
  );
  const suggestionsKey = useMemo(() => visibleExamples.join("||"), [visibleExamples]);
  const lastMessage = messages[messages.length - 1];
  const markProgrammaticScroll = () => {
    autoScrollActivityRef.current = true;
    window.setTimeout(() => {
      autoScrollActivityRef.current = false;
    }, 220);
  };

  useEffect(() => {
    const activeGenerationEl =
      lastMessage?.isStreaming
        ? messageRefs.current[messages.length - 1]
        : isAwaitingResponse
          ? loadingPlaceholderRef.current
          : null;
    const inputEl = inputFieldRef.current;

    if (!activeGenerationEl || !inputEl) {
      onGenerationVisibilityChange(false);
      return;
    }

    const updateGenerationVisibility = () => {
      const activeRect = activeGenerationEl.getBoundingClientRect();
      const inputRect = inputEl.getBoundingClientRect();
      const isVisible =
        activeRect.bottom > 0 &&
        activeRect.top < inputRect.top - 16 &&
        activeRect.bottom <= inputRect.top - 16;

      onGenerationVisibilityChange(isVisible);
    };

    updateGenerationVisibility();

    const scrollContainer = scrollContainerRef.current;
    if (scrollContainer) {
      scrollContainer.addEventListener('scroll', updateGenerationVisibility, { passive: true });
    }

    window.addEventListener('resize', updateGenerationVisibility);

    return () => {
      if (scrollContainer) {
        scrollContainer.removeEventListener('scroll', updateGenerationVisibility);
      }
      window.removeEventListener('resize', updateGenerationVisibility);
    };
  }, [
    inputFieldRef,
    isAwaitingResponse,
    lastMessage?.blocks,
    lastMessage?.id,
    lastMessage?.isStreaming,
    messages.length,
    onGenerationVisibilityChange,
    scrollContainerRef,
  ]);

  useEffect(() => {
    if (!autoScrollEnabled || visibleExamples.length === 0 || lastMessage?.role !== 'ai') return;

    const scrollContainer = scrollContainerRef.current;
    const suggestionsEl = suggestionsRef.current;
    const inputEl = inputFieldRef.current;
    if (!scrollContainer || !suggestionsEl || !inputEl) return;

    const revealSuggestions = () => {
      const suggestionsRect = suggestionsEl.getBoundingClientRect();
      const inputRect = inputEl.getBoundingClientRect();
      const desiredBottom = inputRect.top - revealClearance;
      const overlap = suggestionsRect.bottom - desiredBottom;

      if (overlap > 0) {
        markProgrammaticScroll();
        scrollContainer.scrollBy({ top: overlap, behavior: 'smooth' });
      }
    };

    const timer = window.setTimeout(revealSuggestions, 80);
    return () => window.clearTimeout(timer);
  }, [autoScrollEnabled, suggestionsKey, lastMessage?.id, inputFieldRef, scrollContainerRef, visibleExamples.length]);

  useEffect(() => {
    if (!autoScrollEnabled || (!isAwaitingResponse && !lastMessage?.isStreaming)) return;

    const scrollContainer = scrollContainerRef.current;
    if (!scrollContainer) return;

    let frameId = 0;

    const followGenerationToBottom = () => {
      const activeGenerationEl =
        lastMessage?.isStreaming
          ? messageRefs.current[messages.length - 1]
          : isAwaitingResponse
            ? loadingPlaceholderRef.current
            : null;

      const currentScrollContainer = scrollContainerRef.current;
      if (!autoScrollEnabled || !activeGenerationEl || !currentScrollContainer) {
        return;
      }

      const maxScrollTop =
        currentScrollContainer.scrollHeight - currentScrollContainer.clientHeight;
      const remainingDistance = maxScrollTop - currentScrollContainer.scrollTop;

      if (remainingDistance > 1) {
        markProgrammaticScroll();
        currentScrollContainer.scrollTo({ top: maxScrollTop, behavior: 'auto' });
      }

      frameId = window.requestAnimationFrame(followGenerationToBottom);
    };

    frameId = window.requestAnimationFrame(followGenerationToBottom);
    return () => window.cancelAnimationFrame(frameId);
  }, [
    autoScrollEnabled,
    isAwaitingResponse,
    lastMessage?.blocks,
    lastMessage?.id,
    lastMessage?.isStreaming,
    messages.length,
    inputFieldRef,
    scrollContainerRef,
  ]);

  return (
    <div className={isEmbedded ? "flex min-h-[calc(100dvh-220px)] flex-col py-4" : "flex min-h-[calc(100vh-250px)] flex-col pb-8 pt-12"}>
      <div className={showWelcomeBesideGuide
        ? "ml-[max(330px,calc(50%-160px))] hidden flex-1 items-center min-[760px]:flex"
        : `mx-auto flex w-full max-w-[500px] ${messages.length === 0 ? 'flex-1 items-end pb-10' : 'pb-14 pt-10'}`}>
        <div className="flex max-w-[88%] items-center gap-4 pl-2 text-left">
          <div className="relative flex h-24 w-24 shrink-0 items-center justify-center rounded-full">
            <AvatarLogo />
          </div>
          <p className="max-w-[420px] text-[16px] font-medium leading-[1.45] tracking-[-0.02em] text-[#3b3a35]">
            Hey there, I&apos;m an AI assistant and I respond to your prompts.
          </p>
        </div>
      </div>

      {messages.length > 0 && (
        <div className="mx-auto flex w-full max-w-[500px] flex-col gap-10 pb-6">
          {messages.map((message, index) => (
            (() => {
              const resolvedBlocks = message.blocks ?? [{ type: 'paragraph', text: message.content }];
              const isDividerOnlyMessage =
                message.role === 'ai' &&
                resolvedBlocks.length === 1 &&
                resolvedBlocks[0].type === 'divider';

              return (
                <div 
                  key={message.id} 
                  ref={(el) => messageRefs.current[index] = el}
                  className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'} transition-opacity duration-200`}
                >
                  {message.role === 'user' ? (
                    <div className="max-w-[62%] rounded-[16px] bg-[color:var(--accent)] px-4 py-4 text-[color:var(--accent-foreground)]">
                      <p className="text-[16px] leading-[1.38] tracking-[-0.01em]">{message.content}</p>
                    </div>
                  ) : (
                    <div className={`${isDividerOnlyMessage ? 'w-full pl-2' : 'max-w-[88%] pl-2'} text-[#302f2a]`}>
                      {resolvedBlocks.map((block, blockIndex) => {
                        if (block.type === 'divider') {
                          return (
                            <div key={blockIndex} className="w-full pt-6 pb-12">
                              <div className="h-px w-full bg-[#d6d8df]" />
                            </div>
                          );
                        }

                        if (block.type === 'bullet-list') {
                          return (
                            <ul key={blockIndex} className="mb-5 list-disc space-y-1.5 pl-10 text-[16px] leading-[1.42]">
                              {block.items?.map((item) => <li key={item}>{item}</li>)}
                            </ul>
                          );
                        }

                        if (block.type === 'numbered-list') {
                          return (
                            <ol key={blockIndex} className="mb-6 list-decimal space-y-4 pl-10 text-[17px] leading-[1.42]">
                              {block.items?.map((item) =>
                                message.isStreaming ? (
                                  <li key={item}>{item}</li>
                                ) : (
                                  <li key={item} className="[&>strong]:font-semibold" dangerouslySetInnerHTML={{ __html: item }} />
                                )
                              )}
                            </ol>
                          );
                        }

                        return (
                          <p key={blockIndex} className="mb-5 text-[16px] leading-[1.42] tracking-[-0.01em]">
                            {block.text}
                          </p>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()
          ))}
          {visibleExamples.length > 0 && lastMessage?.role === 'ai' && !lastMessage?.isStreaming && (
            <div ref={suggestionsRef} className="mt-[-16px] scroll-mb-[260px] pl-2">
              <div className="flex flex-wrap gap-3">
                {visibleExamples.map((example, index) => (
                  <Card
                    key={`example-${index}-${example.slice(0, 20).replace(/\s+/g, '-')}`}
                    className={`inline-flex w-fit max-w-full rounded-[18px] border border-dashed border-[#dde1ea] bg-white/88 px-4 py-3 backdrop-blur-sm transition-all duration-200 ${areSuggestionsDisabled ? 'cursor-not-allowed opacity-55' : 'cursor-pointer hover:-translate-y-0.5 hover:bg-[#f6f7fa]'}`}
                    onClick={() => {
                      if (!areSuggestionsDisabled) {
                        onExampleClick(example);
                      }
                    }}
                  >
                    <p className="text-[16px] font-medium leading-[1.35] text-[#636975]">
                      {example}
                    </p>
                  </Card>
                ))}
              </div>
            </div>
          )}
          {isAwaitingResponse && (
            <div ref={loadingPlaceholderRef} className="scroll-mb-[260px] pl-2 pt-6">
              <div className="flex max-w-[88%] items-center gap-4">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center">
                  <DotLottieReact
                    data={themedSparkleLoadingData}
                    autoplay
                    loop
                    speed={0.5}
                    className="pointer-events-none h-8 w-8 scale-[0.84]"
                    renderConfig={{ autoResize: true, devicePixelRatio: 2 }}
                    layout={{ fit: "cover", align: [0.5, 0.5] }}
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-3">
                  <div className="skeleton animate-shimmer h-4 w-[min(100%,520px)] rounded-full" />
                  <div className="skeleton animate-shimmer h-4 w-[min(100%,360px)] rounded-full" />
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Background() {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden">
      <div className="absolute inset-x-0 bottom-0 h-[340px] bg-[linear-gradient(180deg,rgba(255,255,255,0)_0%,rgba(249,251,254,0.9)_100%)]" />
      <div className="absolute bottom-[-70px] left-[-120px] h-[420px] w-[620px] opacity-40">
        <div className="absolute inset-0">
          <svg className="h-full w-full" fill="none" viewBox="0 0 2148 1466">
            <ellipse cx="1074" cy="733" fill="#D0F6F7" rx="574" ry="233" opacity="0.42" />
          </svg>
        </div>
      </div>
      <div className="absolute bottom-[-120px] right-[-160px] h-[520px] w-[860px] opacity-35">
        <div className="absolute inset-0">
          <svg className="h-full w-full" fill="none" viewBox="0 0 2148 1686">
            <ellipse cx="1074" cy="843" fill="#FAE5EA" rx="574" ry="343" opacity="0.42" />
          </svg>
        </div>
      </div>
    </div>
  );
}

interface AchievementsPopoverProps {
  achievements: Achievement[];
  onViewAchievements: () => void;
  anchorRef: React.RefObject<HTMLElement | null>;
}

interface HelpPopoverProps {
  anchorRef: React.RefObject<HTMLElement | null>;
  onTakeTour: () => void;
}

function AchievementsPopover({ achievements, onViewAchievements, anchorRef }: AchievementsPopoverProps) {
  const completedCount = achievements.filter(a => a.completed).length;
  const totalCount = achievements.length;
  const position = useAnchoredPopoverPosition(anchorRef, {
    width: 660,
    maxWidth: 660,
    topOffset: 12,
  });

  return (
    <NotchedPopoverShell position={position} zIndex={220}>
      <div className="space-y-2">
        <div>
          <h3 className="text-[24px] font-semibold tracking-[-0.03em] text-[#302f2a]">Achievements</h3>
          <p className="mt-1 text-[18px] font-medium tracking-[-0.02em] text-[#666975]">
            Achievements attained: {completedCount} of {totalCount}
          </p>
        </div>
        
        <div className="flex flex-wrap gap-2">
          {achievements.map((achievement) => (
            <div 
              key={achievement.id}
              className={`inline-flex max-w-full items-center gap-1 rounded-full px-2 py-1 ${
                achievement.completed 
                  ? 'bg-[#eef8e9]' 
                  : 'bg-[#f2f2f7]'
              }`}
            >
              <div className="flex h-7 w-7 items-center justify-center">
                <svg className={`h-7 w-7 ${achievement.completed ? 'text-[#4fbd3e]' : 'text-[#c9ccd8]'}`} fill="none" viewBox="0 0 24 24">
                  <path d={achievement.completed ? svgPaths.p3652d000 : svgPaths.p33d53300} fill="currentColor" />
                </svg>
              </div>
              <p className={`text-[16px] font-medium tracking-[-0.02em] ${achievement.completed ? 'text-[#302f2a]' : 'text-[#4f5562]'}`}>
                {achievement.title}
              </p>
            </div>
          ))}
        </div>
      </div>
    </NotchedPopoverShell>
  );
}

function HelpPopover({ anchorRef, onTakeTour }: HelpPopoverProps) {
  const position = useAnchoredPopoverPosition(anchorRef, {
    width: 300,
    maxWidth: 300,
    topOffset: 12,
  });

  return (
    <NotchedPopoverShell position={position} zIndex={220}>
      <div className="space-y-4">
        <div className="space-y-2">
          <h3 className="text-[24px] font-semibold tracking-[-0.03em] text-[#302f2a]">
            Unsure where to start?
          </h3>
          <p className="text-[14px] font-medium leading-[1.45] tracking-[-0.02em] text-[#666975]">
            Take a guided tour to learn how to navigate this learning experience.
          </p>
        </div>
        <div className="flex justify-end">
          <Button
            onClick={onTakeTour}
            className="h-10 cursor-pointer rounded-xl bg-[#302f2a] px-4 text-[14px] font-medium text-white shadow-[0_4px_12px_rgba(48,47,42,0.18)] hover:bg-[#54595E] active:bg-[#302f2a]"
          >
            Take guided tour
          </Button>
        </div>
      </div>
    </NotchedPopoverShell>
  );
}

interface AchievementToastProps {
  achievement: Achievement;
  onComplete: () => void;
  inputFieldRef: React.RefObject<HTMLDivElement>;
}

interface CompletionModalProps {
  achievements: Achievement[];
  tokenCount: number;
  elapsedMinutes: number;
  onClose: () => void;
  onRestart: () => void;
}

function CompletionModal({ achievements, tokenCount, elapsedMinutes, onClose, onRestart }: CompletionModalProps) {
  const completedCount = achievements.filter((achievement) => achievement.completed).length;

  return (
    <div className="fixed inset-0 z-[10030] flex items-center justify-center px-8 py-10">
      <div className="absolute inset-0 bg-white/78 backdrop-blur-[8px]" />
      <div
        className={`animate-popover-enter relative w-full max-w-[760px] rounded-[32px] border border-[#cfd3df] bg-white px-10 py-8 shadow-[0_24px_60px_rgba(48,47,42,0.14)] ${isEmbedded ? 'max-h-full overflow-y-auto max-sm:px-4 max-sm:pt-16' : 'overflow-hidden'}`}
        style={{ transformOrigin: '50% 50%' }}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-6 top-6 flex h-11 w-11 items-center justify-center rounded-full text-[#302f2a] transition-colors hover:bg-[#f4f4f7]"
        >
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24">
            <path d={svgPaths.p3fd9e500} fill="currentColor" />
          </svg>
        </button>

        <div className="mx-auto max-w-[620px] text-center">
          <h2 className="text-[58px] font-semibold leading-none tracking-[-0.06em] text-[#111111]">Nice Work!</h2>
          <p className="mx-auto mt-7 max-w-[620px] text-[18px] leading-[1.4] tracking-[-0.02em] text-[#302f2a]">
            You&apos;ve learned the core habits behind stronger prompting. You&apos;re now better equipped to
            write clearer requests, guide outputs, and get more useful responses from AI.
          </p>
          <div className="mt-7 inline-flex items-center gap-3 rounded-full bg-[#f3f4f7] px-5 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.78)]">
            <span className="text-[16px] font-semibold tracking-[-0.03em] text-[#302f2a]">Intro to prompting</span>
            <svg className="h-6 w-6 text-[#45b730]" fill="none" viewBox="0 0 24 24">
              <path d={svgPaths.p3652d000} fill="currentColor" />
            </svg>
          </div>
          <p className="mt-4 text-[16px] font-medium tracking-[-0.02em] text-[#1980ff]">
            {completedCount} of {achievements.length} achievements completed
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {achievements.map((achievement) => (
              <div
                key={achievement.id}
                className={`inline-flex max-w-full items-center gap-1 rounded-full px-2 py-1 ${
                  achievement.completed ? 'bg-[#eef8e9]' : 'bg-[#f2f2f7]'
                }`}
              >
                <div className="flex h-7 w-7 items-center justify-center">
                  <svg
                    className={`h-7 w-7 ${achievement.completed ? 'text-[#4fbd3e]' : 'text-[#c9ccd8]'}`}
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <path d={achievement.completed ? svgPaths.p3652d000 : svgPaths.p33d53300} fill="currentColor" />
                  </svg>
                </div>
                <p className={`text-[16px] font-medium tracking-[-0.02em] ${achievement.completed ? 'text-[#302f2a]' : 'text-[#4f5562]'}`}>
                  {achievement.title}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function AchievementConfetti({ onComplete }: { onComplete: () => void }) {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      onComplete();
    }, 2200);

    return () => window.clearTimeout(timer);
  }, [onComplete]);

  return (
    <div className="pointer-events-none fixed inset-0 z-[10040] overflow-hidden">
      <DotLottieReact
        src={confettiAnimation}
        autoplay
        loop={false}
        className="h-full w-full"
        renderConfig={{ autoResize: true, devicePixelRatio: 2 }}
        layout={{ fit: "cover", align: [0.5, 0.5] }}
      />
    </div>
  );
}

function AchievementToast({ achievement, onComplete, inputFieldRef }: AchievementToastProps) {
  const [bottomOffset, setBottomOffset] = useState(140);

  useEffect(() => {
    const timer = setTimeout(() => {
      onComplete();
    }, 3000);
    
    return () => clearTimeout(timer);
  }, [onComplete]);

  useEffect(() => {
    const updatePosition = () => {
      const inputEl = inputFieldRef.current;
      if (!inputEl) return;

      const inputRect = inputEl.getBoundingClientRect();
      setBottomOffset(window.innerHeight - inputRect.top + 24);
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);

    return () => {
      window.removeEventListener('resize', updatePosition);
    };
  }, [inputFieldRef]);

  return (
    <div
      className="pointer-events-none fixed inset-x-0 z-[10000] flex justify-center px-6"
      style={{ bottom: `${bottomOffset}px` }}
    >
      <div className="animate-achievement-banner inline-flex max-w-[min(560px,calc(100vw-48px))] items-center gap-1 rounded-full bg-[#eef8e9] px-2 py-1 text-[#302f2a] shadow-[0_10px_24px_rgba(74,173,55,0.12)]">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center text-[#4fbd3e]">
          <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24">
            <path d={svgPaths.p3652d000} fill="currentColor" />
          </svg>
        </div>
        <p className="pr-2 text-[16px] font-medium tracking-[-0.02em] text-[#302f2a]">
          {achievement.title}
        </p>
      </div>
    </div>
  );
}

function LibraryHeader({ className = "" }: { className?: string }) {
  const widgetClassName =
    "flex h-12 w-12 items-center justify-center rounded-full border border-[#d7dce7] bg-white/92 text-[#4f5562] shadow-[0_10px_22px_rgba(48,47,42,0.06)] transition-colors hover:bg-[#f4f5f9]";

  return (
    <div className={`fixed inset-x-0 top-0 z-[120] px-10 pt-7 ${className}`}>
      <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-8">
        <div className={`${widgetClassName} min-w-fit`}>
          <img
            src={oreillyLogo}
            alt="O'Reilly"
            className="h-7 w-7 translate-x-[2px] object-contain"
            draggable={false}
          />
        </div>
        <div className="flex min-w-0 flex-1 items-center justify-center">
          <div className="flex w-full max-w-[840px] items-center gap-4 rounded-full border border-[#cfd3df] bg-white/94 px-5 py-3 shadow-[0_12px_28px_rgba(48,47,42,0.06)]">
            <svg className="h-6 w-6 shrink-0 text-[#7a8190]" fill="none" viewBox="0 0 24 24">
              <path
                d="M15.5 14H14.71L14.43 13.73C15.41 12.59 16 11.11 16 9.5C16 5.91 13.09 3 9.5 3C5.91 3 3 5.91 3 9.5C3 13.09 5.91 16 9.5 16C11.11 16 12.59 15.41 13.73 14.43L14 14.71V15.5L19 20.49L20.49 19L15.5 14ZM9.5 14C7.01 14 5 11.99 5 9.5C5 7.01 7.01 5 9.5 5C11.99 5 14 7.01 14 9.5C14 11.99 11.99 14 9.5 14Z"
                fill="currentColor"
              />
            </svg>
            <span className="truncate text-[16px] font-medium tracking-[-0.02em] text-[#b3bac6]">
              Get answers, discover content, etc...
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" className={widgetClassName}>
            <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24">
              <path
                d="M19.14 12.94C19.18 12.64 19.2 12.33 19.2 12C19.2 11.67 19.18 11.36 19.13 11.06L21.19 9.45C21.37 9.31 21.42 9.05 21.31 8.84L19.36 5.46C19.24 5.25 18.99 5.17 18.77 5.25L16.34 6.23C15.84 5.85 15.31 5.53 14.72 5.29L14.36 2.7C14.33 2.46 14.12 2.28 13.88 2.28H10.02C9.78 2.28 9.57 2.46 9.54 2.7L9.18 5.29C8.59 5.53 8.06 5.85 7.56 6.23L5.13 5.25C4.91 5.17 4.66 5.25 4.54 5.46L2.59 8.84C2.47 9.05 2.53 9.31 2.71 9.45L4.77 11.06C4.72 11.36 4.7 11.68 4.7 12C4.7 12.32 4.72 12.64 4.77 12.94L2.71 14.55C2.53 14.69 2.47 14.95 2.59 15.16L4.54 18.54C4.66 18.75 4.91 18.83 5.13 18.75L7.56 17.77C8.06 18.15 8.59 18.47 9.18 18.71L9.54 21.3C9.57 21.54 9.78 21.72 10.02 21.72H13.88C14.12 21.72 14.33 21.54 14.36 21.3L14.72 18.71C15.31 18.47 15.84 18.15 16.34 17.77L18.77 18.75C18.99 18.83 19.24 18.75 19.36 18.54L21.31 15.16C21.42 14.95 21.37 14.69 21.19 14.55L19.14 12.94ZM12 15.6C10.01 15.6 8.4 13.99 8.4 12C8.4 10.01 10.01 8.4 12 8.4C13.99 8.4 15.6 10.01 15.6 12C15.6 13.99 13.99 15.6 12 15.6Z"
                fill="currentColor"
              />
            </svg>
          </button>
          <button type="button" className={widgetClassName}>
            <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24">
              <path
                d="M12 12C14.21 12 16 10.21 16 8C16 5.79 14.21 4 12 4C9.79 4 8 5.79 8 8C8 10.21 9.79 12 12 12ZM12 14C9.33 14 4 15.34 4 18V20H20V18C20 15.34 14.67 14 12 14Z"
                fill="currentColor"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}

function LessonCard({
  lesson,
  onClick,
}: {
  lesson: LibraryLesson;
  onClick?: () => void;
}) {
  const clickable = Boolean(onClick);
  const isFeatured = Boolean(lesson.featured);

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex h-full w-full rounded-[24px] border border-[#cfd3df] bg-white p-6 text-left shadow-[0_14px_30px_rgba(48,47,42,0.06)] transition duration-200 ${
        isFeatured ? 'min-h-[280px]' : 'min-h-[320px] flex-col'
      } ${
        clickable ? 'cursor-pointer hover:-translate-y-0.5 hover:border-[#8f96a6] hover:shadow-[0_18px_32px_rgba(48,47,42,0.09)] active:translate-y-0' : 'hover:border-[#8f96a6]'
      }`}
    >
      {isFeatured ? (
        <div className="grid h-full grid-rows-[1fr_auto] gap-8">
          <div className="grid gap-8 md:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
          <div className="flex min-w-0 flex-col">
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full border app-accent-border bg-[color:var(--app-accent-soft)] px-3 py-1 text-[12px] font-medium tracking-[-0.01em] app-accent-text">
                {lesson.topicLabel}
              </span>
              <span className="rounded-full bg-[#f6f7fa] px-3 py-1 text-[12px] font-medium tracking-[-0.01em] text-[#8a90a0]">
                {lesson.duration}
              </span>
            </div>
            <div className="mt-4 space-y-2">
              <h3 className="font-google-sans max-w-[12ch] text-[52px] font-semibold leading-[0.94] tracking-[-0.06em] text-[#302f2a]">
                {lesson.title}
              </h3>
              <p className="font-google-sans text-[18px] font-medium tracking-[-0.025em] text-[#666975]">
                By {lesson.author}
              </p>
            </div>
          </div>
          <div className="flex min-w-0 flex-col items-start">
            <div className="flex w-full flex-1 flex-col items-start">
              <p className="max-w-[40ch] text-[16px] leading-[1.52] tracking-[-0.02em] text-[#4f5562]">
                {lesson.summary}
              </p>
            </div>
          </div>
          </div>
          <div className="flex w-full items-end justify-between gap-6">
            <div className="flex flex-wrap gap-2">
              {lesson.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-[#e2e5ee] bg-[#fbfbfd] px-3 py-1 text-[12px] font-medium tracking-[-0.01em] text-[#6f7685]"
                >
                  {tag}
                </span>
              ))}
            </div>
            {clickable && (
              <div className="flex items-center gap-2 text-[14px] font-medium tracking-[-0.02em] app-accent-text">
                <span>Resume lesson</span>
                <svg className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" fill="none" viewBox="0 0 24 24">
                  <path
                    d="M12 4L10.59 5.41L16.17 11H4V13H16.17L10.59 18.59L12 20L20 12L12 4Z"
                    fill="currentColor"
                  />
                </svg>
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
            <span className="rounded-full border app-accent-border bg-[color:var(--app-accent-soft)] px-3 py-1 text-[12px] font-medium tracking-[-0.01em] app-accent-text">
              {lesson.topicLabel}
            </span>
            <span className="rounded-full bg-[#f6f7fa] px-3 py-1 text-[12px] font-medium tracking-[-0.01em] text-[#8a90a0]">
              {lesson.duration}
            </span>
          </div>
          <div className="space-y-2">
            <h3 className="font-google-sans text-[28px] font-semibold leading-[1.1] tracking-[-0.04em] text-[#302f2a]">
              {lesson.title}
            </h3>
            <p className="font-google-sans text-[16px] font-medium tracking-[-0.02em] text-[#666975]">
              By {lesson.author}
            </p>
          </div>
          </div>
          <div className="mt-auto flex flex-col items-start gap-4 pt-10">
            <p className="max-w-[34ch] text-[15px] leading-[1.5] tracking-[-0.02em] text-[#4f5562]">
              {lesson.summary}
            </p>
            <div className="flex flex-wrap gap-2">
              {lesson.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-[#e2e5ee] bg-[#fbfbfd] px-3 py-1 text-[12px] font-medium tracking-[-0.01em] text-[#6f7685]"
                >
                  {tag}
                </span>
              ))}
            </div>
            {clickable && (
              <div className="flex items-center gap-2 text-[14px] font-medium tracking-[-0.02em] app-accent-text">
                <span>Open lesson</span>
                <svg className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" fill="none" viewBox="0 0 24 24">
                  <path
                    d="M12 4L10.59 5.41L16.17 11H4V13H16.17L10.59 18.59L12 20L20 12L12 4Z"
                    fill="currentColor"
                  />
                </svg>
              </div>
            )}
          </div>
        </>
      )}
    </button>
  );
}

function ReturnToTutorialWidget({
  title,
  progress,
  onClick,
  isNudging = false,
  showPulse = false,
  className = "",
}: {
  title: string;
  progress: number;
  onClick: () => void;
  isNudging?: boolean;
  showPulse?: boolean;
  className?: string;
}) {
  return (
    <div className={`fixed bottom-8 left-1/2 z-[140] -translate-x-1/2 ${className}`}>
      <div className="relative">
        {showPulse && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-[-6px] rounded-full border-[3px] app-accent-pulse-ring animate-author-avatar-pulse-ring"
          />
        )}
        <button
          type="button"
          onClick={onClick}
          className={`relative flex h-10 items-center gap-3 rounded-full border border-[#cfd3df] bg-white px-4 text-[#302f2a] shadow-[0_14px_30px_rgba(48,47,42,0.08)] transition-colors duration-200 hover:border-[#8f96a6] hover:animate-resume-bar-bounce active:translate-y-0 ${isNudging ? 'animate-resume-bar-bounce' : ''}`}
        >
          <div className="flex items-center gap-2">
            <svg className="h-5 w-5 shrink-0 text-[#302f2a]" fill="none" viewBox="0 0 24 24">
              <path
                d="M12 4V1L8 5L12 9V6C15.31 6 18 8.69 18 12C18 15.31 15.31 18 12 18C8.69 18 6 15.31 6 12H4C4 16.42 7.58 20 12 20C16.42 20 20 16.42 20 12C20 7.58 16.42 4 12 4Z"
                fill="currentColor"
              />
            </svg>
            <span className="max-w-[240px] truncate text-[16px] font-semibold tracking-[-0.03em]">
              {title}
            </span>
          </div>
          <span className="text-[14px] font-medium tracking-[-0.02em] text-[#636975]">
            {Math.round(progress)}% Complete
          </span>
        </button>
      </div>
    </div>
  );
}

function ContentLibraryPage({
  lessons,
  onOpenTutorial,
  tutorialProgress,
  resumeWidgetNeedsAttention = false,
  resumeWidgetShowPulse = false,
  topMotionClass = "",
  contentMotionClass = "",
  bottomMotionClass = "",
}: {
  lessons: LibraryLesson[];
  onOpenTutorial: () => void;
  tutorialProgress: number;
  resumeWidgetNeedsAttention?: boolean;
  resumeWidgetShowPulse?: boolean;
  topMotionClass?: string;
  contentMotionClass?: string;
  bottomMotionClass?: string;
}) {
  const featuredLesson = lessons.find((lesson) => lesson.featured) ?? lessons[0];
  const remainingLessons = lessons.filter((lesson) => lesson.id !== featuredLesson.id);
  const primaryGridLessons = remainingLessons.slice(0, 3);
  const secondaryGridLessons = remainingLessons.slice(3);

  return (
    <div className="relative isolate min-h-screen bg-white">
      <Background />
      <LibraryHeader className={topMotionClass} />
      <main className={`relative z-[20] mx-auto max-w-[1520px] px-10 pb-36 pt-[148px] ${contentMotionClass}`}>
        <div className="space-y-14">
          <section className="space-y-8">
            <div className="max-w-[640px] space-y-3">
                <h1 className="font-google-sans text-[52px] font-semibold leading-[0.98] tracking-[-0.07em] text-[#302f2a]">
                  Build stronger AI skills through focused, guided practice.
                </h1>
                <p className="text-[18px] leading-[1.45] tracking-[-0.02em] text-[#636975]">
                  Explore short lessons that help you write clearer prompts, evaluate outputs more
                  effectively, and apply better prompting habits in real work.
                </p>
            </div>
            <div className="grid auto-rows-fr gap-6 md:grid-cols-2 xl:grid-cols-3">
              <div className="md:col-span-2 xl:col-span-2">
                <LessonCard lesson={featuredLesson} onClick={onOpenTutorial} />
              </div>
              {primaryGridLessons.map((lesson) => (
                <LessonCard key={lesson.id} lesson={lesson} />
              ))}
            </div>
          </section>

          <section className="space-y-6">
            <div className="space-y-2">
              <h2 className="font-google-sans text-[32px] font-semibold tracking-[-0.05em] text-[#302f2a]">
                Keep practicing with related lessons
              </h2>
              <p className="text-[16px] tracking-[-0.02em] text-[#727887]">
                Deepen the same core skills with lessons focused on tone, context, structure, and response quality.
              </p>
            </div>
            <div className="grid auto-rows-fr gap-6 md:grid-cols-2 xl:grid-cols-3">
              {secondaryGridLessons.map((lesson) => (
                <LessonCard key={lesson.id} lesson={lesson} />
              ))}
            </div>
          </section>
        </div>
      </main>

      <ReturnToTutorialWidget
        title="Intro to prompting"
        progress={tutorialProgress}
        onClick={onOpenTutorial}
        isNudging={resumeWidgetNeedsAttention}
        showPulse={resumeWidgetShowPulse}
        className={bottomMotionClass}
      />
    </div>
  );
}

function ViewTransitionOverlay({ mode }: { mode: Exclude<ViewTransitionMode, 'idle'> }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-[500] overflow-hidden">
      <div className={mode === 'opening' ? 'animate-view-open' : 'animate-view-close'}>
        <div className="absolute inset-0 overflow-hidden border border-[#cfd3df] bg-white shadow-[0_24px_60px_rgba(48,47,42,0.16)]">
          <div className={mode === 'opening' ? 'animate-view-overlay-content-open' : 'animate-view-overlay-content-close'}>
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,1)_0%,rgba(251,251,253,1)_100%)]" />
            <div className="absolute left-14 top-7 flex items-start gap-7">
              <div className="h-12 w-12 rounded-full bg-[#f3f2f5]" />
              <div className="flex items-start gap-2">
                <div className="h-24 w-24 rounded-full border-[3px] app-accent-ring bg-white" />
                <div className="flex flex-col gap-2 pt-1">
                  <div className="h-10 w-[260px] rounded-[18px] bg-[#eef0f5]" />
                  <div className="h-8 w-[170px] rounded-[16px] bg-[#eef0f5]" />
                </div>
              </div>
            </div>

            <div className="absolute right-14 top-9 flex items-center gap-2">
              <div className="h-12 w-12 rounded-full bg-[#f3f2f5]" />
              <div className="h-12 w-12 rounded-full bg-[#f3f2f5]" />
              <div className="h-12 w-12 rounded-full bg-[#f3f2f5]" />
            </div>

            <div className="absolute left-1/2 top-[290px] h-px w-[500px] -translate-x-1/2 bg-[#d6d8df]" />

            <div className="absolute left-1/2 top-[420px] flex w-[500px] -translate-x-1/2 items-end gap-4">
              <div className="h-24 w-24 rounded-full bg-[#f5f5f9]" />
              <div className="mb-5 h-6 w-[280px] rounded-full bg-[#eef0f5]" />
            </div>

            <div className="absolute left-1/2 top-[560px] w-[500px] -translate-x-1/2 space-y-4">
              <div className="h-5 w-[360px] rounded-full bg-[#eceef4]" />
              <div className="h-5 w-[420px] rounded-full bg-[#eceef4]" />
              <div className="h-5 w-[310px] rounded-full bg-[#eceef4]" />
            </div>

            <div className="absolute bottom-16 left-1/2 w-[660px] -translate-x-1/2 space-y-3">
              <div className="h-10 rounded-[24px] border border-[#cfd3df] bg-white" />
              <div className="mx-auto h-4 w-[220px] rounded-full bg-[#eef0f5]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function EmbedExpandControl({ className }: { className: string }) {
  const [fullscreen, setFullscreen] = useState(Boolean(document.fullscreenElement));
  const [canExpand, setCanExpand] = useState(document.fullscreenEnabled);

  useEffect(() => {
    const update = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', update);
    return () => document.removeEventListener('fullscreenchange', update);
  }, []);

  if (!canExpand) {
    return (
      <a href={window.location.pathname} target="_blank" rel="noopener noreferrer"
        className={className} aria-label="Open tutorial in a new tab" title="Open tutorial in a new tab">
        <svg aria-hidden="true" className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M5 19 19 5M6 5h13v13" />
        </svg>
      </a>
    );
  }

  const label = fullscreen ? 'Exit fullscreen' : 'Enter fullscreen';
  const toggle = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      if (!document.fullscreenElement) setCanExpand(false);
    }
  };

  return (
    <button type="button" className={className} onClick={toggle} aria-label={label} title={label}>
      <svg aria-hidden="true" className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d={fullscreen ? "M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6" : "M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"} />
      </svg>
    </button>
  );
}

function FixedHeader({ onClose, onRestart, onAuthorClick, onDismissAuthorPopover, tutorialCompleted, achievements, onViewAchievements, authorBadgeRef, authorExpression, authorNeedsAttention = false, authorShowPulse = false, className = "" }: {
  authorExpression: AuthorExpression;
  onClose: () => void; 
  onRestart: () => void; 
  onAuthorClick: () => void;
  onDismissAuthorPopover: () => void;
  tutorialCompleted: boolean;
  achievements: Achievement[];
  onViewAchievements: () => void;
  authorBadgeRef: React.RefObject<HTMLButtonElement | null>;
  authorNeedsAttention?: boolean;
  authorShowPulse?: boolean;
  className?: string;
}) {
  const hasCompletedAchievements = achievements.some(a => a.completed);
  const circularControlClassName =
    "flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-[#f3f2f5] text-[#302f2a] transition-colors duration-150 hover:bg-[#cfd2df] active:bg-[#302f2a] active:text-white";
  const [isAchievementsOpen, setIsAchievementsOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const achievementsPanelRef = useRef<HTMLDivElement>(null);
  const achievementsTriggerRef = useRef<HTMLButtonElement>(null);
  const helpPanelRef = useRef<HTMLDivElement>(null);
  const helpTriggerRef = useRef<HTMLButtonElement>(null);
  const handleMobileControlsClick = () => {};

  const handleToggleAchievements = () => {
    onDismissAuthorPopover();
    setIsHelpOpen(false);
    setIsAchievementsOpen((open) => !open);
  };

  const handleToggleHelp = () => {
    onDismissAuthorPopover();
    setIsAchievementsOpen(false);
    setIsHelpOpen((open) => !open);
  };

  const handleTakeGuidedTour = () => {
    setIsHelpOpen(false);
    onAuthorClick();
  };

  useEffect(() => {
    if (!isAchievementsOpen) return;

    onViewAchievements();

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      const clickedTrigger = achievementsTriggerRef.current?.contains(target);
      const clickedPanel = achievementsPanelRef.current?.contains(target);

      if (!clickedTrigger && !clickedPanel) {
        setIsAchievementsOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsAchievementsOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isAchievementsOpen, onViewAchievements]);

  useEffect(() => {
    if (!isHelpOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      const clickedTrigger = helpTriggerRef.current?.contains(target);
      const clickedPanel = helpPanelRef.current?.contains(target);

      if (!clickedTrigger && !clickedPanel) {
        setIsHelpOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsHelpOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isHelpOpen]);

  return (
    <div className={`fixed inset-x-0 top-0 pointer-events-auto ${isEmbedded ? 'px-6 pt-5 max-sm:px-4' : 'px-14 pt-7 max-[480px]:px-4 max-[480px]:pt-5'} ${isAchievementsOpen ? 'z-[240]' : 'z-[200]'} ${className}`}>
      <div className={`flex items-start justify-between max-[480px]:relative ${isEmbedded ? 'gap-2' : 'gap-8'}`}>
        <div className="flex items-start gap-7 max-[480px]:gap-4">
          {!isEmbedded && <button
            onClick={() => {
              onDismissAuthorPopover();
              onClose();
            }}
            className={`mt-2 max-[480px]:mt-0 ${circularControlClassName}`}
            type="button"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24">
              <path d={svgPaths.p3fd9e500} fill="currentColor" />
            </svg>
          </button>}
          <div className="flex items-start gap-2 max-[480px]:gap-3">
            <AuthorBadge
              expression={authorExpression}
              onClick={onAuthorClick}
              buttonRef={authorBadgeRef}
              isNudging={authorNeedsAttention}
              showPulse={authorShowPulse}
            />
            <div className="flex flex-col gap-2 pt-1 max-[480px]:gap-1 max-[480px]:pt-0">
              <div className="inline-flex max-w-fit items-center gap-2 rounded-[18px] bg-[#eef0f5] px-4 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] max-[480px]:px-3 max-[480px]:py-1.5">
                <span className="text-[16px] font-semibold tracking-[-0.03em] text-[#302f2a] max-[480px]:text-[14px]">
                  Intro to prompting
                </span>
                <svg className="h-5 w-5 max-[480px]:h-4 max-[480px]:w-4" fill="none" viewBox="0 0 24 24">
                  <path d={tutorialCompleted ? svgPaths.p3652d000 : svgPaths.p33d53300} fill={tutorialCompleted ? "#45b730" : "#CACBD6"} />
                </svg>
              </div>
              <div className="flex items-center gap-3">
                <div className="rounded-[16px] bg-[#eef0f5] px-4 py-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] max-[480px]:px-3 max-[480px]:py-1">
                  <span className="text-[14px] font-medium text-[#302f2a] max-[480px]:text-[12px]">
                    by <span className="underline underline-offset-2">Miranda Mota</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className={`flex items-center gap-2 pt-2 ${isEmbedded ? 'shrink-0' : 'max-[480px]:hidden'}`}>
          <div className={`relative ${isEmbedded ? 'max-[580px]:hidden' : ''} ${isAchievementsOpen ? 'z-[230]' : ''}`}>
            <button
              ref={achievementsTriggerRef}
              onClick={handleToggleAchievements}
              className={`relative ${circularControlClassName}`}
              type="button"
              aria-expanded={isAchievementsOpen}
              aria-haspopup="dialog"
            >
              {hasCompletedAchievements && (
                <div className="absolute right-[7px] top-[7px] h-3.5 w-3.5 rounded-full border-2 border-white bg-[#53c43c]" />
              )}
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24">
                <path
                  d="M19 5H17V3H7V5H5C3.9 5 3 5.9 3 7V8C3 10.55 4.92 12.68 7.39 12.96C7.81 14.09 8.72 14.98 10 15.37V19H7V21H17V19H14V15.37C15.28 14.98 16.19 14.09 16.61 12.96C19.08 12.68 21 10.55 21 8V7C21 5.9 20.1 5 19 5ZM5 8V7H7V10.82C5.84 10.4 5 9.3 5 8ZM19 8C19 9.3 18.16 10.4 17 10.82V7H19V8Z"
                  fill="currentColor"
                />
              </svg>
            </button>
            {isAchievementsOpen && (
              <>
                <div ref={achievementsPanelRef}>
                  <AchievementsPopover
                    achievements={achievements}
                    onViewAchievements={onViewAchievements}
                    anchorRef={achievementsTriggerRef}
                  />
                </div>
              </>
            )}
          </div>
          <div className={`relative ${isEmbedded ? 'max-[580px]:hidden' : ''} ${isHelpOpen ? 'z-[230]' : ''}`}>
            <button
              ref={helpTriggerRef}
              onClick={handleToggleHelp}
              className={circularControlClassName}
              type="button"
              aria-expanded={isHelpOpen}
              aria-haspopup="dialog"
            >
              <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24">
                <path
                  d="M11 18H13V16H11V18ZM12 6C10.9 6 10 6.9 10 8H8C8 5.79 9.79 4 12 4C14.21 4 16 5.79 16 8C16 9.93 14.64 10.85 13.71 11.48C13.01 11.95 12.5 12.3 12.5 13H10.5C10.5 11.26 11.72 10.44 12.62 9.84C13.4 9.32 14 8.92 14 8C14 6.9 13.1 6 12 6Z"
                  fill="currentColor"
                />
              </svg>
            </button>
            {isHelpOpen && (
              <div ref={helpPanelRef}>
                <HelpPopover
                  anchorRef={helpTriggerRef}
                  onTakeTour={handleTakeGuidedTour}
                />
              </div>
            )}
          </div>
          <button
            onClick={() => {
              onDismissAuthorPopover();
              setIsAchievementsOpen(false);
              setIsHelpOpen(false);
              onRestart();
            }}
            className={`${circularControlClassName} ${isEmbedded ? 'max-[580px]:hidden' : ''}`}
            type="button"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24">
              <path
                d="M17.65 6.35C16.2 4.9 14.21 4 12 4C7.58 4 4.01 7.58 4.01 12C4.01 16.42 7.58 20 12 20C15.73 20 18.84 17.45 19.73 14H17.65C16.82 16.33 14.6 18 12 18C8.69 18 6.01 15.31 6.01 12C6.01 8.69 8.69 6 12 6C13.66 6 15.14 6.69 16.22 7.78L13 11H20V4L17.65 6.35Z"
                fill="currentColor"
              />
            </svg>
          </button>
          {isEmbedded && <EmbedExpandControl className={circularControlClassName} />}
        </div>
        {!isEmbedded && <div className="hidden max-[480px]:absolute max-[480px]:right-0 max-[480px]:top-0 max-[480px]:block">
          <button
            onClick={handleMobileControlsClick}
            className={circularControlClassName}
            type="button"
            aria-label="Mobile controls"
          >
            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24">
              <path d="M12 8C13.1 8 14 7.1 14 6C14 4.9 13.1 4 12 4C10.9 4 10 4.9 10 6C10 7.1 10.9 8 12 8Z" fill="currentColor" />
              <path d="M12 14C13.1 14 14 13.1 14 12C14 10.9 13.1 10 12 10C10.9 10 10 10.9 10 12C10 13.1 10.9 14 12 14Z" fill="currentColor" />
              <path d="M12 20C13.1 20 14 19.1 14 18C14 16.9 13.1 16 12 16C10.9 16 10 16.9 10 18C10 19.1 10.9 20 12 20Z" fill="currentColor" />
            </svg>
          </button>
        </div>}
      </div>
    </div>
  );
}

interface InputFieldProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  tokenCount: number;
  inputFieldRef: React.RefObject<HTMLDivElement>;
  tokenInfoRef: React.RefObject<HTMLButtonElement | null>;
  onTokenInfoClick: () => void;
  disabled?: boolean;
}

function InputField({ value, onChange, onSend, tokenCount, inputFieldRef, tokenInfoRef, onTokenInfoClick, disabled = false }: InputFieldProps) {
  const hasInput = value.trim().length > 0;
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    const textareaEl = textareaRef.current;
    if (!textareaEl) return;

    textareaEl.style.height = '0px';

    const computedStyle = window.getComputedStyle(textareaEl);
    const lineHeight = Number.parseFloat(computedStyle.lineHeight) || 24;
    const paddingTop = Number.parseFloat(computedStyle.paddingTop) || 0;
    const paddingBottom = Number.parseFloat(computedStyle.paddingBottom) || 0;
    const borderTop = Number.parseFloat(computedStyle.borderTopWidth) || 0;
    const borderBottom = Number.parseFloat(computedStyle.borderBottomWidth) || 0;
    const contentHeight = textareaEl.scrollHeight;
    const maxHeight = lineHeight * 10 + paddingTop + paddingBottom + borderTop + borderBottom;
    const nextHeight = Math.min(contentHeight, maxHeight);
    const collapsedHeight = lineHeight + paddingTop + paddingBottom + borderTop + borderBottom;

    textareaEl.style.height = `${nextHeight}px`;
    textareaEl.style.overflowY = contentHeight > maxHeight ? 'auto' : 'hidden';
    setIsExpanded(contentHeight > collapsedHeight + 2);
  }, [value, disabled]);

  return (
    <div ref={inputFieldRef} className="mx-auto w-full max-w-[660px] space-y-3">
      <div className={`relative rounded-[24px] border px-4 py-0 shadow-[0_10px_24px_rgba(78,88,108,0.06)] backdrop-blur-sm ${disabled ? 'cursor-not-allowed border-[#e5e6ec] bg-[#f4f4f7]' : 'border-[#cfd3df] bg-white/92'}`}>
        <div className="relative">
          <Textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={disabled ? (isEmbedded ? "Input disabled" : "Input temporarily disabled") : "Send a message"}
            disabled={disabled}
            rows={1}
            className={`max-h-[calc(1.5em*10+32px)] min-h-[40px] w-full border-none bg-transparent px-0 py-4 text-[16px] leading-[1.5] shadow-none placeholder:text-[#a0a0aa] focus-visible:ring-0 md:text-[16px] ${isExpanded ? 'pb-14 pr-0' : 'pr-12'} ${disabled ? 'text-[#a9abb4]' : 'text-[#302f2a]'}`}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                onSend();
              }
            }}
          />
        </div>
        <button
          onClick={onSend}
          disabled={disabled || !hasInput}
          className={`absolute right-4 flex h-[32px] w-[32px] items-center justify-center rounded-full transition-[background-color,color,top,bottom,transform] duration-200 ${
            isExpanded ? 'bottom-4 translate-x-[4px]' : 'top-1/2 -translate-y-1/2 translate-x-[4px]'
          } ${
            disabled
              ? 'cursor-not-allowed bg-transparent text-[#44443E]'
              : hasInput
                ? 'app-accent-bg app-accent-bg-hover text-white'
                : 'bg-[#ececf2] text-[#4E4D47] hover:bg-[#e2e3ea]'
          }`}
        >
          {disabled ? (
            <svg className="h-[24px] w-[24px]" fill="none" viewBox="0 0 24 24">
              <path
                d="M12 2C6.48 2 2 6.48 2 12S6.48 22 12 22S22 17.52 22 12S17.52 2 12 2ZM4 12C4 7.58 7.58 4 12 4C13.85 4 15.55 4.63 16.9 5.69L5.69 16.9C4.63 15.55 4 13.85 4 12ZM12 20C10.15 20 8.45 19.37 7.1 18.31L18.31 7.1C19.37 8.45 20 10.15 20 12C20 16.42 16.42 20 12 20Z"
                fill="currentColor"
              />
            </svg>
          ) : (
            <svg className="h-[24px] w-[24px]" fill="none" viewBox="0 0 24 24">
              <path
                d="M12 18V6"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="2.2"
              />
              <path
                d="M7 11L12 6L17 11"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2.2"
              />
            </svg>
          )}
        </button>
      </div>
      <div className="flex items-center justify-center gap-2 text-[14px] tracking-[-0.01em]">
        <span className="text-[#9b9da7]">Tokens used</span>
        <div className="flex items-center gap-1 text-[#63656d]">
          <span>{Math.round(tokenCount)}</span>
          <span>/</span>
          <span>5000</span>
        </div>
        <button
          ref={tokenInfoRef}
          type="button"
          onClick={onTokenInfoClick}
          className="app-accent-text underline [text-underline-offset:2px] hover:opacity-80"
        >
          What&apos;s a token?
        </button>
      </div>
    </div>
  );
}

function TokenInfoPopover({ anchorRef }: { anchorRef: React.RefObject<HTMLElement | null> }) {
  const position = useAnchoredPopoverPosition(anchorRef, {
    width: 420,
    maxWidth: 420,
    topOffset: -174,
    edgePadding: 16,
  });

  return (
    <NotchedPopoverShell position={position} zIndex={180} className="p-5" notchSide="bottom">
      <div className="space-y-4">
        <p className="text-[14px] font-medium leading-[1.5] tracking-[-0.01em] text-[#302f2a]">
          A token is a unit of measure for LLMs (Large Language Models) which may represent words,
          characters, or phrases.
        </p>
        <p className="text-[14px] font-medium leading-[1.5] tracking-[-0.01em] text-[#302f2a]">
          It “costs” tokens to provide instructions as well as for LLMs to process and output
          responses.
        </p>
      </div>
    </NotchedPopoverShell>
  );
}

export default function App() {
  const isDev = import.meta.env.DEV;
  const [currentStep, setCurrentStep] = useState(1);
  const [hasStartedTutorial, setHasStartedTutorial] = useState(false);
  const [showTutorial, setShowTutorial] = useState(true);
  const [viewTransition, setViewTransition] = useState<ViewTransitionMode>('idle');
  const [showSpeechBubble, setShowSpeechBubble] = useState(true);
  const [tutorialCompleted, setTutorialCompleted] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [tokenCount, setTokenCount] = useState(0);
  const [dismissedPrompts, setDismissedPrompts] = useState<Set<string>>(new Set());
  const [achievements, setAchievements] = useState<Achievement[]>(initialAchievements);
  const [showAchievementToast, setShowAchievementToast] = useState<Achievement | null>(null);
  const [confettiRunId, setConfettiRunId] = useState(0);
  const [hasPlayedCompletionConfetti, setHasPlayedCompletionConfetti] = useState(false);
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [hasEverSentMessage, setHasEverSentMessage] = useState(false);
  const [isAwaitingResponse, setIsAwaitingResponse] = useState(false);
  const [guideMessage, setGuideMessage] = useState<GuideMessage | null>(null);
  const [isAuthorPopoverLoading, setIsAuthorPopoverLoading] = useState(false);
  const [isDebugAuthorPopoverThinking, setIsDebugAuthorPopoverThinking] = useState(false);
  const [isAuthorBadgeNudging, setIsAuthorBadgeNudging] = useState(false);
  const [isAuthorBadgePulsing, setIsAuthorBadgePulsing] = useState(false);
  const [isResumeWidgetNudging, setIsResumeWidgetNudging] = useState(false);
  const [isResumeWidgetPulsing, setIsResumeWidgetPulsing] = useState(false);
  const [isStreamingAutoscrollEnabled, setIsStreamingAutoscrollEnabled] = useState(true);
  const [isGenerationAreaVisible, setIsGenerationAreaVisible] = useState(false);
  const [stepActivity, setStepActivity] = useState<Record<number, StepActivity>>({});
  const [isTokenPopoverOpen, setIsTokenPopoverOpen] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const autoScrollActivityRef = useRef(false);
  const lastKnownScrollTopRef = useRef(0);
  const inputFieldRef = useRef<HTMLDivElement>(null);
  const authorBadgeRef = useRef<HTMLButtonElement>(null);
  const tokenInfoRef = useRef<HTMLButtonElement>(null);
  const tutorialStartedAtRef = useRef<number | null>(null);
  const tutorialCompletedAtRef = useRef<number | null>(null);
  const viewTransitionTimersRef = useRef<number[]>([]);
  const aiStreamingTimersRef = useRef<number[]>([]);

  // Loading state management
  const [loadingState, setLoadingState] = useState<LoadingState>({
    header: false,
    authorAndBubble: false,
    chatArea: false,
    inputField: false,
    complete: false
  });

  const currentTutorialStep = tutorialSteps.find(step => step.id === currentStep);
  const lastMessage = messages[messages.length - 1];
  const currentStepActivity = stepActivity[currentStep] ?? {
    sentExamples: [],
    sentCustomInput: false,
    completed: false,
  };
  const displayedPrompts = currentTutorialStep
    ? [...currentTutorialStep.examples, ...currentTutorialStep.additionalExamples].filter(
        (prompt) => !dismissedPrompts.has(prompt)
      )
    : [];
  const isPromptInputDisabled = isAwaitingResponse || currentTutorialStep?.inputMode === 'disabled';
  const canAdvanceTutorialStep = currentTutorialStep ? currentStepActivity.completed : false;
  const shouldNudgeAuthorAvatar =
    !showSpeechBubble &&
    !isAuthorPopoverLoading &&
    (
      !hasStartedTutorial ||
      (hasStartedTutorial && guideMessage?.actionLabel === 'Next' && canAdvanceTutorialStep)
    );
  const welcomeInstruction = [
    'I am going to assume you have never used AI before. In this tutorial, I will show you how to write prompts that produce clearer, more useful responses.',
    'Let’s compare a few prompts, look at what changes in the replies, and then try it yourself.'
  ];
  const visibleSpeechInstruction = hasStartedTutorial ? (guideMessage?.body ?? currentTutorialStep?.instruction ?? []) : welcomeInstruction;
  const visibleSpeechActionLabel = hasStartedTutorial ? guideMessage?.actionLabel : 'Get Started!';
  const visibleSpeechBlockedActionLabel = hasStartedTutorial ? currentTutorialStep?.blockedActionLabel : undefined;
  const isExecutionInstructionState =
    hasStartedTutorial &&
    Boolean(currentTutorialStep) &&
    !canAdvanceTutorialStep;
  const shouldShowAuthorThinkingState = isAuthorPopoverLoading || isDebugAuthorPopoverThinking;
  const authorExpression = hasStartedTutorial
    ? guideMessage?.expression ?? currentTutorialStep?.expression ?? 'welcome'
    : 'welcome';
  const isGenerationActive = isAwaitingResponse || Boolean(lastMessage?.isStreaming);
  const speechBubbleContentSignature = [
    currentStep,
    shouldShowAuthorThinkingState ? 'loading' : 'ready',
    visibleSpeechActionLabel ?? '',
    visibleSpeechBlockedActionLabel ?? '',
    ...visibleSpeechInstruction,
  ].join('|');
  const completionElapsedMinutes = (() => {
    if (!tutorialStartedAtRef.current) return 0;
    const endTime = tutorialCompletedAtRef.current ?? Date.now();
    return Math.max(1, Math.round((endTime - tutorialStartedAtRef.current) / 60000));
  })();
  const tutorialProgress = tutorialCompleted
    ? 100
    : Math.max(
        hasStartedTutorial ? 18 : 8,
        Math.round((achievements.filter((achievement) => achievement.completed).length / achievements.length) * 100)
      );
  const tutorialTopMotionClass =
    viewTransition === 'opening'
      ? 'animate-view-top-enter'
      : viewTransition === 'closing'
        ? 'animate-view-top-exit'
        : '';
  const tutorialContentMotionClass =
    viewTransition === 'opening'
      ? 'animate-view-content-enter'
      : viewTransition === 'closing'
        ? 'animate-view-content-exit'
        : '';
  const tutorialBottomMotionClass =
    viewTransition === 'opening'
      ? 'animate-view-bottom-enter'
      : viewTransition === 'closing'
        ? 'animate-view-bottom-exit'
        : '';
  const libraryTopMotionClass =
    viewTransition === 'closing'
      ? 'animate-view-top-enter'
      : viewTransition === 'opening'
        ? 'animate-view-top-exit'
        : '';
  const libraryContentMotionClass =
    viewTransition === 'closing'
      ? 'animate-view-content-enter'
      : viewTransition === 'opening'
        ? 'animate-view-content-exit'
        : '';
  const libraryBottomMotionClass =
    viewTransition === 'closing'
      ? 'animate-view-bottom-enter'
      : viewTransition === 'opening'
        ? 'animate-view-bottom-exit'
        : '';

  const createStepKickoffMessage = (step: TutorialStep): ChatMessage => {
    return {
      id: `ai-step-${step.id}-${Date.now()}`,
      role: 'ai',
      content: '',
      blocks: [{ type: 'divider' }]
    };
  };

  const markCurrentStepCompleted = (stepId: number) => {
    setStepActivity(prev => ({
      ...prev,
      [stepId]: {
        ...(prev[stepId] ?? { sentExamples: [], sentCustomInput: false, completed: false }),
        completed: true,
      },
    }));
  };

  const trackStepInteraction = (messageContent: string, source: 'example' | 'custom-input') => {
    if (!currentTutorialStep) return;

    setStepActivity(prev => {
      const existing = prev[currentTutorialStep.id] ?? {
        sentExamples: [],
        sentCustomInput: false,
        completed: false,
      };

      const sentExamples =
        source === 'example' && !existing.sentExamples.includes(messageContent)
          ? [...existing.sentExamples, messageContent]
          : existing.sentExamples;
      const sentCustomInput = existing.sentCustomInput || source === 'custom-input';

      let completed = existing.completed;

      if (currentTutorialStep.completionMode === 'examples') {
        const requiredCount = currentTutorialStep.requiredExampleCount ?? currentTutorialStep.examples.length;
        completed = sentExamples.filter(example => currentTutorialStep.examples.includes(example)).length >= requiredCount;
      } else if (currentTutorialStep.completionMode === 'custom-input') {
        completed = sentCustomInput;
      }

      return {
        ...prev,
        [currentTutorialStep.id]: {
          sentExamples,
          sentCustomInput,
          completed,
        },
      };
    });
  };

  const createAiResponse = (messageContent: string): ChatMessage => {
    if (currentStep === 1 && messageContent === tutorialSteps[0].examples[0]) {
      return {
        id: `ai-${Date.now()}`,
        role: 'ai',
        content: "Here are some ideas for a team event:",
        blocks: [
          { type: 'paragraph', text: 'Here are some ideas for a team event:' },
          {
            type: 'bullet-list',
            items: [
              'A dinner outing',
              'A team game night',
              'A group workshop',
              'A casual lunch',
              'A celebration party'
            ]
          },
          { type: 'paragraph', text: 'If you want more relevant ideas, tell me the team size, whether the event is remote or in person, and what kind of atmosphere you want.' }
        ]
      };
    }

    if (currentStep === 1 && messageContent === tutorialSteps[0].examples[1]) {
      return {
        id: `ai-${Date.now()}`,
        role: 'ai',
        content: 'Here are 5 ideas for a remote end-of-year team event for 20 coworkers:',
        blocks: [
          { type: 'paragraph', text: 'Here are 5 ideas for a remote end-of-year team event for 20 coworkers:' },
          {
            type: 'numbered-list',
            items: [
              '<strong>Virtual trivia session:</strong> Run a short team trivia game with small prizes and rotating hosts.',
              '<strong>Online game hour:</strong> Use a simple game platform that works well for a group of 20 people.',
              '<strong>Remote tasting event:</strong> Send snacks or drinks in advance and host a shared tasting call.',
              '<strong>Year-end recognition event:</strong> Share team wins, short shout-outs, and light awards for coworkers.',
              '<strong>Virtual workshop:</strong> Bring in a host for an activity like drawing, cooking, or a guided class.'
            ]
          },
          { type: 'paragraph', text: 'Because the request names the setting, the event goal, and the group size, the ideas are more specific and easier to use.' }
        ]
      };
    }

    if (currentStep === 2 && messageContent === tutorialSteps[1].examples[0]) {
      return {
        id: `ai-${Date.now()}`,
        role: 'ai',
        content: 'Here is a launch email.',
        blocks: [
          { type: 'paragraph', text: 'Subject: New product launch' },
          { type: 'paragraph', text: 'Hi there, we are excited to launch our new product. It will help teams stay organized and get more done. Let us know if you would like to learn more.' }
        ]
      };
    }

    if (currentStep === 2 && messageContent === tutorialSteps[1].examples[1]) {
      return {
        id: `ai-${Date.now()}`,
        role: 'ai',
        content: 'Here is a more contextual launch email.',
        blocks: [
          { type: 'paragraph', text: 'Subject: A simpler way to manage projects without spreadsheets' },
          { type: 'paragraph', text: 'Hi there, today we are introducing a project management tool built for small business teams that have outgrown spreadsheets. It gives you one place to track deadlines, assign work, and see progress clearly without adding enterprise-level complexity.' },
          { type: 'paragraph', text: 'If your team is juggling projects across email, spreadsheets, and meetings, this launch is designed to make that workflow much easier.' }
        ]
      };
    }

    if (currentStep === 3 && messageContent === tutorialSteps[2].examples[0]) {
      return {
        id: `ai-${Date.now()}`,
        role: 'ai',
        content: 'Machine learning is a field of AI that allows systems to learn from data.',
        blocks: [
          { type: 'paragraph', text: 'Machine learning is a field of AI that allows systems to learn from data instead of relying only on fixed rules. It is used for tasks like prediction, classification, recommendation, and automation across many industries.' }
        ]
      };
    }

    if (currentStep === 3 && messageContent === tutorialSteps[2].examples[1]) {
      return {
        id: `ai-${Date.now()}`,
        role: 'ai',
        content: 'Here are 3 bullet points.',
        blocks: [
          {
            type: 'bullet-list',
            items: [
              'Machine learning finds patterns in historical data so businesses can make better predictions, such as forecasting sales.',
              'It improves decisions at scale, for example by helping support teams prioritize tickets based on urgency.',
              'It powers personalization, such as recommending the next best product or message for a specific customer.'
            ]
          }
        ]
      };
    }

    if (currentStep === 4) {
      return {
        id: `ai-${Date.now()}`,
        role: 'ai',
        content: 'Here is a revised version.',
        blocks: [
          { type: 'paragraph', text: 'Here is a revised version based on your request. This is a common way to use AI: ask for a draft, then ask it to rewrite, shorten, or change the tone.' },
          { type: 'paragraph', text: 'When you experiment here, notice how small follow-up instructions change the wording, length, and style of the reply.' }
        ]
      };
    }

    if (currentStep === 5) {
      return {
        id: `ai-${Date.now()}`,
        role: 'ai',
        content: 'This prompt combines the main ideas well.',
        blocks: [
          { type: 'paragraph', text: 'This is a strong final prompt. It tells the AI what you want, who it is for, what format to use, and what limits to follow.' },
          { type: 'paragraph', text: 'That is the core pattern to use when you ask AI to help with real work.' }
        ]
      };
    }

    return {
      id: `ai-${Date.now()}`,
      role: 'ai',
      content: "Thanks for trying that prompt! Each refinement makes the output more useful.",
      blocks: [{ type: 'paragraph', text: "Thanks for trying that prompt! Each refinement makes the output more useful." }]
    };
  };

  const streamAiResponse = (fullMessage: ChatMessage, onComplete?: () => void) => {
    const fullBlocks = fullMessage.blocks ?? [{ type: 'paragraph', text: fullMessage.content }];
    const totalWords = fullBlocks.reduce((total, block) => total + getBlockWordCount(block), 0);

    if (totalWords === 0) {
      setMessages((prev) => [...prev, { ...fullMessage, isStreaming: false }]);
      setIsAwaitingResponse(false);
      onComplete?.();
      return;
    }

    const messageId = fullMessage.id;
    const dividerBlocks = fullBlocks.filter((block) => block.type === 'divider');
    const revealIntervalMs = 42;

    setMessages((prev) => [
      ...prev,
      {
        ...fullMessage,
        content: '',
        blocks: dividerBlocks,
        isStreaming: true,
      },
    ]);

    for (let wordIndex = 1; wordIndex <= totalWords; wordIndex += 1) {
      const timer = window.setTimeout(() => {
        const partialBlocks = buildPartialBlocks(fullBlocks, wordIndex);
        const mergedBlocks =
          dividerBlocks.length > 0 && partialBlocks.length > 0
            ? [...dividerBlocks, ...partialBlocks]
            : partialBlocks.length > 0
              ? partialBlocks
              : dividerBlocks;

        setMessages((prev) =>
          prev.map((message) =>
            message.id === messageId
              ? {
                  ...message,
                  blocks: mergedBlocks,
                  content: stripHtmlTags(fullMessage.content),
                  isStreaming: wordIndex < totalWords,
                }
              : message
          )
        );

        if (wordIndex === 1) {
          setIsAwaitingResponse(false);
        }

        if (wordIndex === totalWords) {
          onComplete?.();
        }
      }, wordIndex * revealIntervalMs);

      aiStreamingTimersRef.current.push(timer);
    }
  };

  const getGuideMessageForPrompt = (messageContent: string): GuideMessage | null => {
    if (currentStep === 1 && messageContent === tutorialSteps[0].examples[0]) {
      return {
        expression: 'curious',
        body: [
          'This answer is not wrong, but it is generic because the request is broad.',
          'When your request is too open-ended, the AI makes guesses about what you want, and those guesses often do not match what you expected.'
        ],
        actionLabel: 'Next'
      };
    }

    if (currentStep === 1 && messageContent === tutorialSteps[0].examples[1]) {
      return {
        expression: 'encouraging',
        body: [
          'This version gives the AI a clearer request: how many ideas you want, what kind of event this is, and who it is for.',
          'Once the request is clearer, the response is usually more useful and closer to what you expected.'
        ],
        actionLabel: 'Next'
      };
    }

    if (currentStep === 2 && messageContent === tutorialSteps[1].examples[0]) {
      return {
        expression: 'curious',
        body: [
          'This prompt can produce something usable, but it still leaves the AI guessing who the message is for and what is being launched.',
          'Now compare it with the second prompt and notice how extra context changes the language and focus of the response.'
        ],
        actionLabel: 'Next'
      };
    }

    if (currentStep === 2 && messageContent === tutorialSteps[1].examples[1]) {
      return {
        expression: 'encouraging',
        body: [
          'This version gives the AI a target audience, a product, and a problem those people already know.',
          'That extra context gives the response less room to drift and makes it easier for the AI to match the situation.'
        ],
        actionLabel: 'Next'
      };
    }

    if (currentStep === 3 && messageContent === tutorialSteps[2].examples[0]) {
      return {
        expression: 'curious',
        body: [
          'The answer may be fine, but it is still doing extra work for you because you have to reorganize it yourself.',
          'Run the second prompt and notice how asking for a format makes the response easier to scan and use right away.'
        ],
        actionLabel: 'Next'
      };
    }

    if (currentStep === 3 && messageContent === tutorialSteps[2].examples[1]) {
      return {
        expression: 'encouraging',
        body: [
          'This prompt asks for a structure and a target audience, so the result is easier to scan and easier to use.',
          'A small instruction about format can make a large difference in how useful the response is.'
        ],
        actionLabel: 'Next'
      };
    }

    if (currentStep === 4) {
      return {
        expression: 'encouraging',
        body: [
          'Good. This step teaches another core AI habit: you can improve a reply by following up instead of starting over.',
          'Keep testing how words like shorter, friendlier, clearer, or more formal affect the result, then continue when you are ready.'
        ],
        actionLabel: 'Continue'
      };
    }

    if (currentStep === 5) {
      return {
        expression: 'celebrating',
        body: [
          'That final prompt pulls the main ideas together into one clear request.',
          'You have now used the core pattern for working with AI: say what you want, add context, ask for a format, and include useful limits.'
        ],
        actionLabel: 'Complete Tutorial'
      };
    }

    return null;
  };

  // Achievement unlock function
  const unlockAchievement = (achievementId: string) => {
    setAchievements(prev => {
      const achievement = prev.find(a => a.id === achievementId);
      if (achievement && !achievement.completed) {
        const updatedAchievements = prev.map(a => 
          a.id === achievementId 
            ? { ...a, completed: true, viewed: false }
            : a
        );
        
        // Show achievement toast
        const unlockedAchievement = updatedAchievements.find(a => a.id === achievementId);
        if (unlockedAchievement) {
          setShowAchievementToast(unlockedAchievement);
        }
        
        return updatedAchievements;
      }
      return prev;
    });
  };

  // Mark achievements as viewed when popover is opened
  const handleViewAchievements = () => {
    setAchievements(prev => 
      prev.map(a => ({ ...a, viewed: true }))
    );
  };

  useEffect(() => {
    if (!isTokenPopoverOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!tokenInfoRef.current?.contains(target)) {
        setIsTokenPopoverOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsTokenPopoverOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isTokenPopoverOpen]);

  useEffect(() => {
    if (isGenerationActive) return;
    setIsStreamingAutoscrollEnabled(true);
  }, [isGenerationActive]);

  useEffect(() => {
    const scrollContainer = scrollContainerRef.current;
    if (!scrollContainer) return;

    lastKnownScrollTopRef.current = scrollContainer.scrollTop;

    const handleScroll = () => {
      const currentScrollTop = scrollContainer.scrollTop;

      if (autoScrollActivityRef.current) {
        lastKnownScrollTopRef.current = currentScrollTop;
        return;
      }

      if (
        isGenerationActive &&
        isStreamingAutoscrollEnabled &&
        currentScrollTop < lastKnownScrollTopRef.current - 2
      ) {
        setIsStreamingAutoscrollEnabled(false);
      }

      lastKnownScrollTopRef.current = currentScrollTop;
    };

    scrollContainer.addEventListener('scroll', handleScroll, { passive: true });
    return () => scrollContainer.removeEventListener('scroll', handleScroll);
  }, [isGenerationActive, isStreamingAutoscrollEnabled]);

  useEffect(() => {
    if (!shouldNudgeAuthorAvatar) {
      setIsAuthorBadgeNudging(false);
      setIsAuthorBadgePulsing(false);
      return;
    }

    let releaseNudgeTimeout: number | undefined;
    let releasePulseTimeout: number | undefined;
    const triggerNudge = () => {
      setIsAuthorBadgeNudging(true);
      setIsAuthorBadgePulsing(true);

      releaseNudgeTimeout = window.setTimeout(() => {
        setIsAuthorBadgeNudging(false);
      }, 420);

      releasePulseTimeout = window.setTimeout(() => {
        setIsAuthorBadgePulsing(false);
      }, 960);
    };

    const intervalId = window.setInterval(triggerNudge, 1200);

    return () => {
      window.clearInterval(intervalId);
      if (releaseNudgeTimeout) {
        window.clearTimeout(releaseNudgeTimeout);
      }
      if (releasePulseTimeout) {
        window.clearTimeout(releasePulseTimeout);
      }
      setIsAuthorBadgeNudging(false);
      setIsAuthorBadgePulsing(false);
    };
  }, [shouldNudgeAuthorAvatar]);

  useEffect(() => {
    const shouldNudgeResumeWidget = !showTutorial && viewTransition === 'idle';

    if (!shouldNudgeResumeWidget) {
      setIsResumeWidgetNudging(false);
      setIsResumeWidgetPulsing(false);
      return;
    }

    let releaseNudgeTimeout: number | undefined;
    let releasePulseTimeout: number | undefined;
    const triggerNudge = () => {
      setIsResumeWidgetNudging(true);
      setIsResumeWidgetPulsing(true);

      releaseNudgeTimeout = window.setTimeout(() => {
        setIsResumeWidgetNudging(false);
      }, 420);

      releasePulseTimeout = window.setTimeout(() => {
        setIsResumeWidgetPulsing(false);
      }, 960);
    };

    const intervalId = window.setInterval(triggerNudge, 1200);

    return () => {
      window.clearInterval(intervalId);
      if (releaseNudgeTimeout) {
        window.clearTimeout(releaseNudgeTimeout);
      }
      if (releasePulseTimeout) {
        window.clearTimeout(releasePulseTimeout);
      }
      setIsResumeWidgetNudging(false);
      setIsResumeWidgetPulsing(false);
    };
  }, [showTutorial, viewTransition]);

  // Progressive loading sequence
  useEffect(() => {
    const loadingSequence = [
      { key: 'header', delay: 300 },
      { key: 'authorAndBubble', delay: 600 },
      { key: 'chatArea', delay: 900 },
      { key: 'inputField', delay: 1200 },
      { key: 'complete', delay: 1500 }
    ];

    const timeouts = loadingSequence.map(({ key, delay }) => 
      setTimeout(() => {
        setLoadingState(prev => ({ ...prev, [key]: true }));
      }, delay)
    );

    return () => timeouts.forEach(clearTimeout);
  }, []);

  // Initialize prompts when tutorial step changes
  useEffect(() => {
    if (currentTutorialStep) {
      setDismissedPrompts(new Set());
      setGuideMessage(null);
    }
  }, [currentStep, currentTutorialStep]);

  // Achievement triggers
  useEffect(() => {
    if (hasEverSentMessage) {
      unlockAchievement('first-prompt');
    }

    if (stepActivity[1]?.completed) {
      unlockAchievement('practiced-prompting');
    }

    if (stepActivity[2]?.completed) {
      unlockAchievement('generated-image');
    }

    if (stepActivity[3]?.completed) {
      unlockAchievement('refined-responses');
    }

    if (stepActivity[4]?.completed) {
      unlockAchievement('systematic-methods');
    }

    if (tutorialCompleted) {
      unlockAchievement('various-use-cases');
    }
  }, [hasEverSentMessage, stepActivity, tutorialCompleted]);

  useEffect(() => {
    const allAchievementsCompleted = achievements.length > 0 && achievements.every((achievement) => achievement.completed);

    if (allAchievementsCompleted && !hasPlayedCompletionConfetti) {
      setConfettiRunId(prev => prev + 1);
      setHasPlayedCompletionConfetti(true);
    }
  }, [achievements, hasPlayedCompletionConfetti]);

  // Scroll to bottom when messages change
  const scrollToBottom = () => {
    if (scrollContainerRef.current) {
      autoScrollActivityRef.current = true;
      setTimeout(() => {
        if (scrollContainerRef.current) {
          scrollContainerRef.current.scrollTo({
            top: scrollContainerRef.current.scrollHeight,
            behavior: 'smooth'
          });
          window.setTimeout(() => {
            autoScrollActivityRef.current = false;
          }, 180);
        }
      }, 100);
    }
  };

  useEffect(() => {
    if (!isDev) return;

    const handleDebugThinkingShortcut = (event: KeyboardEvent) => {
      if (event.code !== 'KeyT' || !event.shiftKey || event.metaKey || event.ctrlKey || event.altKey) return;

      const target = event.target as HTMLElement | null;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable
      ) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      if (!showTutorial) {
        setShowTutorial(true);
      }
      setShowSpeechBubble(true);
      setIsAuthorPopoverLoading(false);
      setIsAchievementsOpen(false);
      setIsHelpOpen(false);
      setIsTokenPopoverOpen(false);
      setIsDebugAuthorPopoverThinking((previous) => !previous);
    };

    document.addEventListener('keydown', handleDebugThinkingShortcut, true);

    return () => {
      document.removeEventListener('keydown', handleDebugThinkingShortcut, true);
    };
  }, [isDev, showTutorial]);

  useEffect(() => {
    return () => {
      viewTransitionTimersRef.current.forEach((timer) => window.clearTimeout(timer));
      aiStreamingTimersRef.current.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  const sendMessage = (messageContent: string, source: 'example' | 'custom-input') => {
    const newMessages = [...messages, { id: `user-${Date.now()}`, role: 'user' as const, content: messageContent }];
    setMessages(newMessages);
    setTokenCount(prev => prev + messageContent.length / 4); // Rough token estimation
    setIsStreamingAutoscrollEnabled(true);
    setIsAwaitingResponse(true);
    trackStepInteraction(messageContent, source);
    setGuideMessage(null);

    if (hasStartedTutorial) {
      setShowSpeechBubble(true);
      setIsAuthorPopoverLoading(true);
    }
    
    if (!hasEverSentMessage) {
      setHasEverSentMessage(true);
    }

    // Scroll to bottom after adding user message
    scrollToBottom();

    // Simulate AI response
    setTimeout(() => {
      setTokenCount(prev => prev + 50);
      const aiResponse = createAiResponse(messageContent);

      streamAiResponse(aiResponse, () => {
        scrollToBottom();

        window.setTimeout(() => {
          setGuideMessage(getGuideMessageForPrompt(messageContent));
          setIsAuthorPopoverLoading(false);
        }, 1200);
      });
    }, 1000);
  };

  const handleExampleClick = (example: string) => {
    if (isAwaitingResponse) return;
    sendMessage(example, 'example');
    setDismissedPrompts(prev => new Set([...prev, example]));
  };

  const handleSendMessage = () => {
    if (!inputValue.trim()) return;

    sendMessage(inputValue, 'custom-input');
    setInputValue('');
  };

  const handleStartTutorial = () => {
    if (!currentTutorialStep) return;

    tutorialStartedAtRef.current = Date.now();
    tutorialCompletedAtRef.current = null;
    setHasStartedTutorial(true);
    setGuideMessage(null);
    setIsAuthorPopoverLoading(false);
    setMessages([createStepKickoffMessage(currentTutorialStep)]);
    setDismissedPrompts(new Set());
    setShowSpeechBubble(true);
  };

  const handleNextStep = () => {
    if (!hasStartedTutorial) {
      handleStartTutorial();
      return;
    }

    if (!canAdvanceTutorialStep) return;

    if (currentStep < tutorialSteps.length) {
      markCurrentStepCompleted(currentStep);
      const nextStep = currentStep + 1;
      const nextTutorialStep = tutorialSteps.find(step => step.id === nextStep);
      setCurrentStep(nextStep);
      setShowSpeechBubble(true);
      setGuideMessage(null);
      setIsAuthorPopoverLoading(false);
      setDismissedPrompts(new Set());
      if (nextTutorialStep) {
        setMessages(prev => [...prev, createStepKickoffMessage(nextTutorialStep)]);
      }
    } else {
      markCurrentStepCompleted(currentStep);
      setTutorialCompleted(true);
      setShowSpeechBubble(false);
      tutorialCompletedAtRef.current = Date.now();
      setShowCompletionModal(true);
    }
  };

  const handleCloseTutorial = () => {
    if (!showTutorial || viewTransition !== 'idle') return;

    setViewTransition('closing');
    viewTransitionTimersRef.current.forEach((timer) => window.clearTimeout(timer));
    viewTransitionTimersRef.current = [
      window.setTimeout(() => {
        setShowTutorial(false);
      }, 190),
      window.setTimeout(() => {
        setViewTransition('idle');
        viewTransitionTimersRef.current = [];
      }, 540),
    ];
  };

  const handleCloseSpeechBubble = () => {
    setShowSpeechBubble(false);
  };

  const handleOpenSpeechBubble = () => {
    if (!showTutorial) {
      setShowTutorial(true);
    }

    setShowSpeechBubble(true);
  };

  const handleToggleTokenPopover = () => {
    setIsTokenPopoverOpen((open) => !open);
  };

  const handleRestartTutorial = () => {
    setCurrentStep(1);
    setHasStartedTutorial(false);
    setMessages([]);
    setInputValue('');
    setTokenCount(0);
    setIsAwaitingResponse(false);
    setGuideMessage(null);
    setIsAuthorPopoverLoading(false);
    setShowSpeechBubble(true);
    setTutorialCompleted(false);
    setDismissedPrompts(new Set());
    setHasEverSentMessage(false);
    setAchievements(initialAchievements);
    setShowAchievementToast(null);
    setConfettiRunId(0);
    setHasPlayedCompletionConfetti(false);
    setShowCompletionModal(false);
    setStepActivity({});
    setIsTokenPopoverOpen(false);
    tutorialStartedAtRef.current = null;
    tutorialCompletedAtRef.current = null;
    
    // Reset loading state
    setLoadingState({
      header: false,
      authorAndBubble: false,
      chatArea: false,
      inputField: false,
      complete: false
    });
    
    // Restart loading sequence
    const loadingSequence = [
      { key: 'header', delay: 300 },
      { key: 'authorAndBubble', delay: 600 },
      { key: 'chatArea', delay: 900 },
      { key: 'inputField', delay: 1200 },
      { key: 'complete', delay: 1500 }
    ];

    const timeouts = loadingSequence.map(({ key, delay }) => 
      setTimeout(() => {
        setLoadingState(prev => ({ ...prev, [key]: true }));
      }, delay)
    );

    return () => timeouts.forEach(clearTimeout);
  };

  const handleOpenTutorialFromLibrary = () => {
    if (showTutorial || viewTransition !== 'idle') return;

    setViewTransition('opening');
    viewTransitionTimersRef.current.forEach((timer) => window.clearTimeout(timer));
    viewTransitionTimersRef.current = [
      window.setTimeout(() => {
        setShowTutorial(true);
      }, 170),
      window.setTimeout(() => {
        setViewTransition('idle');
        viewTransitionTimersRef.current = [];
      }, 520),
    ];
  };

  const libraryView = (
    <ContentLibraryPage
      lessons={libraryLessons}
      onOpenTutorial={handleOpenTutorialFromLibrary}
      tutorialProgress={tutorialProgress}
      resumeWidgetNeedsAttention={isResumeWidgetNudging}
      resumeWidgetShowPulse={isResumeWidgetPulsing}
      topMotionClass={libraryTopMotionClass}
      contentMotionClass={libraryContentMotionClass}
      bottomMotionClass={libraryBottomMotionClass}
    />
  );

  const tutorialView = (
    <div className={isEmbedded ? "relative isolate h-dvh overflow-clip bg-white" : "relative isolate min-h-screen bg-white"}>
      <Background />
      
      {/* Fixed Header - with loading animation */}
      {!loadingState.header ? (
        <HeaderSkeleton />
      ) : (
        <FixedHeader 
          onClose={handleCloseTutorial} 
          onRestart={handleRestartTutorial}
          onAuthorClick={handleOpenSpeechBubble}
          onDismissAuthorPopover={handleCloseSpeechBubble}
          tutorialCompleted={tutorialCompleted}
          achievements={achievements}
          onViewAchievements={handleViewAchievements}
          authorBadgeRef={authorBadgeRef}
          authorExpression={shouldShowAuthorThinkingState ? 'thoughtful' : authorExpression}
          authorNeedsAttention={isAuthorBadgeNudging}
          authorShowPulse={isAuthorBadgePulsing}
          className={`animate-fade-in loading-delay-300 ${tutorialTopMotionClass}`}
        />
      )}
      
      {/* Main Content - Conditionally scrollable with loading */}
      <div 
        ref={scrollContainerRef}
        data-scroll-container
        className={`relative z-0 ${isEmbedded ? 'top-[108px] h-[calc(100dvh-108px)]' : 'h-screen pt-[128px]'} ${messages.length > 0 || isAwaitingResponse ? 'overflow-y-auto' : 'overflow-y-hidden'} ${tutorialContentMotionClass}`}
      >
        <div className={`mx-auto flex min-h-full w-full max-w-[1260px] flex-col ${isEmbedded ? 'px-5 pb-[156px]' : 'px-8 pb-[260px]'}`}>
          {!loadingState.chatArea ? (
            <ChatAreaSkeleton />
          ) : (
            <div className="animate-slide-up loading-delay-900">
              <Conversation
                messages={messages}
                showWelcomeBesideGuide={isEmbedded && !hasStartedTutorial && showSpeechBubble}
                scrollContainerRef={scrollContainerRef}
                inputFieldRef={inputFieldRef}
                suggestedExamples={displayedPrompts}
                onExampleClick={handleExampleClick}
                dismissedPrompts={dismissedPrompts}
                isAwaitingResponse={isAwaitingResponse}
                areSuggestionsDisabled={isAwaitingResponse}
                autoScrollEnabled={isStreamingAutoscrollEnabled}
                autoScrollActivityRef={autoScrollActivityRef}
                onGenerationVisibilityChange={setIsGenerationAreaVisible}
              />
            </div>
          )}
          
          {/* Input Field - with loading animation */}
          {!loadingState.inputField ? (
            <div className="container mx-auto px-4">
              <InputFieldSkeleton />
            </div>
          ) : (
            <>
              <div className={`pointer-events-none fixed inset-x-0 bottom-0 z-[85] ${isEmbedded ? 'h-[154px]' : 'h-[220px]'} bg-[linear-gradient(180deg,rgba(255,255,255,0)_0%,rgba(255,255,255,0.3)_18%,rgba(255,255,255,0.68)_42%,rgba(255,255,255,0.92)_68%,rgba(255,255,255,1)_100%)]`} />
              {!isStreamingAutoscrollEnabled && isGenerationActive && !isGenerationAreaVisible && (
                <div className={`fixed inset-x-0 ${isEmbedded ? 'bottom-[130px]' : 'bottom-[168px]'} z-[92] px-8 ${tutorialBottomMotionClass}`}>
                  <div className="mx-auto flex w-full max-w-[660px] justify-center">
                    <button
                      type="button"
                      onClick={() => {
                        setIsStreamingAutoscrollEnabled(true);
                        scrollToBottom();
                      }}
                      className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-[#d7dce7] bg-white/92 text-[#4f5562] shadow-[0_10px_22px_rgba(48,47,42,0.06)] transition-colors duration-200 hover:bg-[#f4f5f9] active:bg-white"
                      aria-label="Resume auto-scroll"
                    >
                      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24">
                        <path
                          d="M4 12L5.41 13.41L11 7.83V20H13V7.83L18.59 13.41L20 12L12 4L4 12Z"
                          transform="rotate(180 12 12)"
                          fill="currentColor"
                        />
                        <path d="M0 0H24V24H0V0Z" fill="none" />
                      </svg>
                    </button>
                  </div>
                </div>
              )}
              <div className={`fixed inset-x-0 z-[90] ${isEmbedded ? 'bottom-5 px-4' : 'bottom-16 px-8'} ${tutorialBottomMotionClass}`}>
                <InputField 
                  value={inputValue}
                  onChange={setInputValue}
                  onSend={handleSendMessage}
                  tokenCount={tokenCount}
                  inputFieldRef={inputFieldRef}
                  tokenInfoRef={tokenInfoRef}
                  onTokenInfoClick={handleToggleTokenPopover}
                  disabled={isPromptInputDisabled}
                />
              </div>
            </>
          )}
        </div>
      </div>

      {isTokenPopoverOpen && <TokenInfoPopover anchorRef={tokenInfoRef} />}

      {currentTutorialStep && showTutorial && showSpeechBubble && loadingState.authorAndBubble && (
        <SpeechBubble
          key={speechBubbleContentSignature}
          instruction={visibleSpeechInstruction}
          onNext={handleNextStep}
          onClose={handleCloseSpeechBubble}
          currentStep={currentStep}
          totalSteps={tutorialSteps.length}
          actionLabel={visibleSpeechActionLabel}
          canAdvance={hasStartedTutorial ? canAdvanceTutorialStep : true}
          blockedActionLabel={visibleSpeechBlockedActionLabel}
          isLoading={shouldShowAuthorThinkingState}
          anchorRef={authorBadgeRef}
          actionMode={isExecutionInstructionState ? 'dismiss' : 'advance'}
        />
      )}

      {/* Achievement Toast */}
      {confettiRunId > 0 && (
        <AchievementConfetti
          key={confettiRunId}
          onComplete={() => setConfettiRunId(0)}
        />
      )}

      {showAchievementToast && (
        <AchievementToast
          achievement={showAchievementToast}
          onComplete={() => setShowAchievementToast(null)}
          inputFieldRef={inputFieldRef}
        />
      )}

      {showCompletionModal && (
        <CompletionModal
          achievements={achievements}
          tokenCount={tokenCount}
          elapsedMinutes={completionElapsedMinutes}
          onClose={() => setShowCompletionModal(false)}
          onRestart={handleRestartTutorial}
        />
      )}
    </div>
  );

  return (
    <>
      {showTutorial ? tutorialView : libraryView}
      {viewTransition !== 'idle' && <ViewTransitionOverlay mode={viewTransition} />}
    </>
  );
}
