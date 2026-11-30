import { events, isHoliday, fmtDate, channelStats, weather, weekdayMean, WEEKDAYS, eventEffect, fmt, fmtPct, lagCorr, bestLag, days, mean, byDate, channelById, corrWithPed } from './data';

export const recommendations = (() => {
  const cs = channelStats().sort((a, b) => b.r - a.r);
  const top = cs[0];
  const trendsLag = bestLag('trends');
  const newsLag = bestLag('news');
  const wds = [1, 2, 3, 4, 5, 6].map((w) => ({ w, v: weekdayMean[w] })).sort((a, b) => a.v - b.v);
  const weakest = wds[0], strongest = wds.at(-1);
  const rainPct = Math.abs(weather.rainEffect * 100);
  const coldBin = weather.bins[0];
  const brk = events.find((e) => e.id === 'unibreak'), lec = events.find((e) => e.id === 'lectures');
  const breakDays = brk ? days.filter((d) => d.date >= brk.start && d.date <= brk.end && d.dow !== 0 && !isHoliday(d.date)) : [];
  const lectureDays = lec ? days.filter((d) => d.date >= lec.start && d.dow !== 0) : [];
  const breakVsLecture = mean(lectureDays.map((d) => d.pedestrians)) / mean(breakDays.map((d) => d.pedestrians)) - 1;
  const sats = days.filter((d) => d.dow === 6);
  const peakSat = sats.reduce((a, b) => (b.pedestrians > a.pedestrians ? b : a), sats[0]), firstSat = sats[0];
  const xmasSat = peakSat?.pedestrians, novSat = firstSat?.pedestrians;
  const igR = corrWithPed('instagram'), tkR = corrWithPed('tiktok');
  const reviews = channelById.reviews;

  return [
    { id: 'rain', title: 'Indoor promotions with retailers on rainy days', channel: 'instagram', priority: 'High',
      basis: `Rainy days (≥1 mm) have ${fmt(rainPct)}% ${weather.rainEffect < 0 ? 'fewer' : 'more'} pedestrians than dry days on the same weekday (${weather.nWet} rainy vs. ${weather.nDry} dry days).`,
      rec: 'Prepare a rain-day package with Ludgeristraße retailers (stamp card, café voucher, "dry shopping" route through arcades). Trigger it the evening before when the forecast shows rain.',
      effect: `Recover part of the rain loss. Recovering a third would add about ${fmt(Math.abs(weather.rainEffect) / 3 * 100)}% footfall on rainy days.` },
    { id: 'weekday', title: `Social media push before ${WEEKDAYS[weakest.w]}s`, channel: 'instagram', priority: 'High',
      basis: `${WEEKDAYS[weakest.w]} is the weakest shopping day (${fmt(weakest.v)} pedestrians on average vs. ${fmt(strongest.v)} on ${WEEKDAYS[strongest.w]}).`,
      rec: `Post city-centre offers and after-work events every ${WEEKDAYS[(weakest.w + 6) % 7]} evening, and run a recurring "${WEEKDAYS[weakest.w]} in the city" format.`,
      effect: `Lift ${WEEKDAYS[weakest.w]} footfall by 5–10% (about ${fmt(weakest.v * 0.05)}–${fmt(weakest.v * 0.1)} people).` },
    { id: 'lag', title: trendsLag.r >= 0.4 ? `Start campaigns ${trendsLag.lag} days before events` : 'Start event campaigns 2–3 days ahead and test the timing', channel: 'news', priority: 'High',
      basis: `Google search interest correlates most with footfall at a lag of ${trendsLag.lag} days (r = ${fmt(trendsLag.r, 2)}); news coverage at ${newsLag.lag} days (r = ${fmt(newsLag.r, 2)}).`,
      rec: trendsLag.r >= 0.4 ? 'Schedule press releases and paid search for the window in which online interest leads visits, not on the event day itself.' : 'The lead signal is weak (search interest follows a weekly cycle, so long lags mostly repeat the weekday pattern). Start press work 2–3 days before an event, when news coverage typically builds, and A/B-test start dates for the next event.',
      effect: 'Higher reach in the decision window, with stronger arrivals on event days.' },
    { id: 'channel', title: `Focus budget on ${top.label}`, channel: top.id, priority: 'Medium',
      basis: `${top.label} has the highest correlation with pedestrian counts of all channels (r = ${fmt(top.r, 2)}). The lowest is ${cs.at(-1).label} (r = ${fmt(cs.at(-1).r, 2)}).`,
      rec: `Move part of the content budget to ${top.label}, and track it as an early indicator in the weekly report.`,
      effect: 'Better reach per euro in the channel that best mirrors real visits.' },
    { id: 'students', title: 'Welcome-back offers for students after the break', channel: 'tiktok', priority: 'Medium',
      basis: `Footfall on lecture days after the break was ${fmtPct(breakVsLecture)} compared with the lecture break.`,
      rec: 'Run a student welcome-back week with the University of Münster and the AStA (discount codes, TikTok/Instagram creators, campus flyers) at each semester start and after the Christmas break.',
      effect: 'More visits from 45,000+ students on otherwise quiet January weekdays.' },
    { id: 'events', title: 'Extend the Christmas market effect into the shops', channel: 'facebook', priority: 'Medium',
      basis: `On event days, footfall is ${fmtPct(eventEffect.pedUplift)} and mentions are ${fmtPct(eventEffect.menUplift)} compared with normal days on the same weekday (${eventEffect.nEv} event days).`,
      rec: 'Link the market route to Ludgeristraße with signage and a joint "market and shop" voucher. Promote it on Facebook groups, where planning-related posts dominate.',
      effect: 'Convert market visitors into shoppers. Highest value on weekday evenings.' },
    { id: 'january', title: 'January campaign against the post-holiday dip', channel: 'news', priority: 'Medium',
      basis: `The busiest Saturday reached ${fmt(xmasSat)} pedestrians (${fmtDate(peakSat.date)}) vs. ${fmt(novSat)} on the first Saturday of the period (${fmtDate(firstSat.date)}).`,
      rec: 'Plan a January theme (winter sales, culture weekend, "Münster light nights") with media partners. Book coverage at the start of January.',
      effect: 'Smooth the seasonal drop and keep the city centre in the news.' },
    { id: 'reviews', title: 'Answer reviews in peak weeks', channel: 'reviews', priority: 'Low',
      basis: `Review portals are among the channels that follow footfall most closely (r = ${fmt(corrWithPed('reviews'), 2)}). Crowding is a recurring negative topic.`,
      rec: 'Have city marketing and retailers answer Google Maps and Tripadvisor reviews weekly during peak weeks, and point to quieter visiting times.',
      effect: 'Better ratings, and visitors spread more evenly across the week.' },
    { id: 'cold', title: 'Warm-up offers on frosty days', channel: 'instagram', priority: 'Low',
      basis: `On days below 0 °C, footfall is at ${fmt(coldBin.idx * 100)}% of the weekday average (${coldBin.n} days).`,
      rec: 'Promote warm drinks, indoor culture and heated waiting areas on Instagram stories when frost is forecast.',
      effect: 'Smaller drop on cold days.' },
    { id: 'skulptur', title: 'Lead-in campaign for Skulptur Projekte 2027', channel: 'youtube', priority: 'Low',
      basis: `International interest shows up in YouTube and search (city walks and travel vlogs are top topics). Instagram (r = ${fmt(igR, 2)}) and TikTok (r = ${fmt(tkR, 2)}) already track visits.`,
      rec: 'Start a 12-month video series with artists and locations ahead of Skulptur Projekte 2027 and link it to city-centre offers.',
      effect: 'Build international reach well before the 2027 peak season.' },
  ];
})();
export const PRIORITY_ORDER = { High: 0, Medium: 1, Low: 2 };
