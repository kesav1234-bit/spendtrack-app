import React from 'react';
import { UserRound } from 'lucide-react';

export const AboutUsPage: React.FC = () => (
  <article className="w-full space-y-5 py-4 text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
    <header className="flex items-center gap-4">
      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
        <UserRound className="h-7 w-7" />
      </div>
      <div>
        <p className="text-base font-semibold text-emerald-700">Meet the creator</p>
        <h2 className="mt-1 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Kesav L
        </h2>
        <p className="text-base text-slate-500">Creator of SpendTrack</p>
      </div>
    </header>

    <header>
      <h2 className="text-3xl font-bold tracking-tight text-slate-900">About Us</h2>
    </header>

    <div className="space-y-5">
      <p>
        <strong className="text-xl font-semibold text-slate-900">
          A clearer picture of your money, all in one place.
        </strong>
      </p>
      <p>
        SpendTrack is a personal finance tracking app created to help you understand your everyday
        money habits. It brings your spending, transfers, budgets, and investments together, so you
        can see how money moves through your life without having to piece it together from notes,
        messages, or separate lists.
      </p>
      <p>
        I created SpendTrack to make tracking money feel simple and approachable. You can record what
        you spend on food, clothes, bills, transport, and other categories; keep track of money you
        send to friends or family; and note how much you contribute to investments. Weekly and
        monthly summaries help you spot patterns, while budgets give you a practical way to check
        your progress and see when you may be getting close to a limit.
      </p>
      <p>
        SpendTrack is designed to help you make sense of your finances at your own pace. Whether you
        are trying to reduce unnecessary spending, plan your monthly budget, or simply know where
        your money went, the goal is to make that information easier to see and use.
      </p>
      <p>
        <strong className="font-semibold text-slate-900">
          My goal is to help you feel more informed and in control of your money—one transaction at a
          time.
        </strong>
      </p>
      <p className="text-sm leading-6">
        SpendTrack is a tracking tool. Investment values are entered for personal record-keeping,
        and the app does not provide financial or investment advice.
      </p>
    </div>
  </article>
);
