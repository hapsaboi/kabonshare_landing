// What really happens to an application in NexOps, in order.
const STEPS = [
  ['You apply', 'Send your CV and answer a few questions. There is no account to create.'],
  ['We read it', 'A person reads every application. We write back either way.'],
  ['We talk', 'If it looks like a fit, you choose an interview time that suits you.'],
  ['You decide', 'Your offer comes in writing. Read it and answer online.'],
]

export default function HiringSteps() {
  return (
    <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10">
      {STEPS.map(([name, text], i) => (
        <li key={name} className="border-t-2 border-body pt-5">
          <span className="font-display text-sm font-bold text-primary tabular-nums">{i + 1}</span>
          <h3 className="mt-2 font-display text-2xl font-bold text-body">{name}</h3>
          <p className="mt-2 text-muted leading-relaxed">{text}</p>
        </li>
      ))}
    </ol>
  )
}
