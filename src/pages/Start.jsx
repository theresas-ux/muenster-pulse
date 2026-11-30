import { Link } from 'react-router-dom';
import { days, channels, fmt, fmtK, fmtDate, range, weather, forecast, channelStats, mean } from '../lib/data';
import { recommendations } from '../lib/recs';

export default function Start() {
  const last = days.at(-1);
  const top = channelStats().sort((a, b) => b.r - a.r)[0];
  const fc = forecast.points.reduce((s, p) => s + p.forecast, 0);
  const high = recommendations.filter((r) => r.priority === 'High').length;
  const tiles = [
    { to: '/overview', title: 'Overview', text: 'The selected day at a glance: footfall, mentions, search interest and weather.', stat: `${fmt(last.pedestrians)} pedestrians on ${fmtDate(last.date, { day: 'numeric', month: 'short' })}` },
    { to: '/channels', title: 'Channels', text: 'News, social media, review portals and Google Trends, each with its own deep dive.', stat: `${channels.length + 1} channels · closest to footfall: ${top.label}` },
    { to: '/insights', title: 'Insights', text: 'What drives footfall, explained simply: weekdays, weather, events and online interest.', stat: `Rain means ${fmt(Math.abs(weather.rainEffect * 100))}% fewer pedestrians` },
    { to: '/compare', title: 'Compare', text: 'Put two days or two weeks side by side.', stat: 'Pick any two days in the calendar' },
    { to: '/forecast', title: 'Forecast', text: 'A simple outlook for the next 7 days after the data ends.', stat: `~${fmtK(fc)} pedestrians expected in 7 days` },
    { to: '/recommendations', title: 'Recommendations', text: 'Marketing actions, each backed by a number from the data.', stat: `${recommendations.length} recommendations · ${high} high priority` },
    { to: '/report', title: 'Report', text: 'Printable weekly, monthly or yearly report, exported as PDF.', stat: 'Weekly and monthly available' },
    { to: '/methodology', title: 'Data sources & methodology', text: 'Which data is real, which is simulated, and how it is calculated.', stat: `${days.length} days · Ø ${fmtK(mean(days.map((d) => d.pedestrians)))} passages per day` },
  ];
  return (
    <div className="mx-auto max-w-[1280px] px-5 pt-20 sm:px-10 sm:pt-28">
      <div className="mb-5 text-sm text-white/85">++ Ludgeristraße, Münster · {fmtDate(range.from)} – {fmtDate(range.to)}</div>
      <h1 className="display max-w-4xl text-[44px] sm:text-[72px]">How busy is Münster’s city centre, and how much is the city talked about?</h1>
      <p className="mt-6 max-w-2xl text-[18px] text-white/85">Real pedestrian counts from Ludgeristraße, compared with Google searches, weather and (simulated) media and social media mentions.</p>
      <div className="mt-14 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map((t, i) => (
          <Link key={t.to} to={t.to}
            className="group flex min-h-[210px] flex-col rounded-md bg-[rgba(24,24,24,0.55)] p-5 backdrop-blur-md transition-colors hover:bg-[#FDFDFD] hover:text-[#181818] focus-visible:bg-[#FDFDFD] focus-visible:text-[#181818]">
            <span className="text-[13px] opacity-70">0{i + 1}</span>
            <span className="display mt-3 text-[28px]">{t.title}</span>
            <span className="mt-2 text-sm opacity-80">{t.text}</span>
            <span className="mt-auto flex items-end justify-between gap-3 border-t border-current/20 pt-3 text-[13px]" style={{ borderColor: 'color-mix(in srgb, currentColor 25%, transparent)' }}>
              <span className="opacity-90">{t.stat}</span>
              <span className="shrink-0 translate-x-0 transition-transform group-hover:translate-x-1">Open →</span>
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
