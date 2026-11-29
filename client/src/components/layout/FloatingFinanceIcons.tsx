import { FC } from 'react';
import { MdAccountBalance, MdAccountBalanceWallet, MdPieChart, MdReceiptLong, MdShowChart } from 'react-icons/md';
import { IconType } from 'react-icons';

// Five finance icons in frosted glass tiles that drift and turn forever,
// placed around the edges so the form stays clear.
const ICONS: { Icon: IconType; pos: string; size: string; anim: string; delay: string }[] = [
  { Icon: MdShowChart, pos: 'top-[10%] left-[6%]', size: 'h-20 w-20 text-4xl', anim: 'glass-float-a', delay: '0s' },
  { Icon: MdAccountBalance, pos: 'top-[16%] right-[8%]', size: 'h-24 w-24 text-5xl', anim: 'glass-float-b', delay: '-4s' },
  { Icon: MdAccountBalanceWallet, pos: 'bottom-[14%] left-[8%]', size: 'h-24 w-24 text-5xl', anim: 'glass-float-b', delay: '-9s' },
  { Icon: MdPieChart, pos: 'bottom-[22%] right-[6%]', size: 'h-20 w-20 text-4xl', anim: 'glass-float-a', delay: '-6s' },
  { Icon: MdReceiptLong, pos: 'top-[46%] left-[44%]', size: 'h-16 w-16 text-3xl', anim: 'glass-float-a', delay: '-12s' },
];

const FloatingFinanceIcons: FC = () => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
    <div className="absolute -top-24 -left-24 h-80 w-80 rounded-full bg-accent-300/40 blur-3xl" />
    <div className="absolute -bottom-28 -right-20 h-96 w-96 rounded-full bg-primary-300/30 blur-3xl" />
    {ICONS.map(({ Icon, pos, size, anim, delay }, i) => (
      <div key={i} className={`absolute ${pos}`}>
        <div
          className={`${anim} ${size} flex items-center justify-center rounded-3xl border border-white/60 bg-white/30 text-accent-600/70 shadow-lg shadow-black/5 backdrop-blur-md`}
          style={{ animationDelay: delay }}
        >
          <Icon />
        </div>
      </div>
    ))}
  </div>
);

export default FloatingFinanceIcons;
