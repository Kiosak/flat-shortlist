'use client';

import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

type Props = {
  questions: string[];
  disabled?: boolean;
  onChange: (next: string[]) => void;
};

export function QuestionsCard({ questions, disabled, onChange }: Props) {
  const t = useTranslations('apartment');
  const [draft, setDraft] = useState('');

  function addQuestion(e: React.FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    onChange([...questions, text]);
    setDraft('');
  }

  function removeQuestion(index: number) {
    onChange(questions.filter((_, i) => i !== index));
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{t('questions')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <form onSubmit={addQuestion} className="flex gap-2">
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={t('addQuestionPlaceholder')}
            disabled={disabled}
          />
          <Button type="submit" size="sm" disabled={disabled || !draft.trim()}>
            <Plus className="h-4 w-4" />
          </Button>
        </form>

        {questions.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('noQuestions')}</p>
        ) : (
          <ul className="space-y-1.5">
            {questions.map((q, i) => (
              <li
                key={`${i}-${q}`}
                className="flex items-start justify-between gap-2 rounded-lg border bg-muted/50 px-3 py-2 text-sm text-foreground"
              >
                <span className="leading-snug">• {q}</span>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => removeQuestion(i)}
                  aria-label="Remove question"
                  className="shrink-0 rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
