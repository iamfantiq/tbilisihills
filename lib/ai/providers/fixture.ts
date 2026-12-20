// Test mode: deterministic, scripted replies with the real tools. NOT an AI model.
// Used for local development and automated tests without credentials. The config never
// enables it in production.

import type { ModelSession, Provider, StepResult, ToolCall } from "../agent";
import type { Criteria } from "../criteria";
import type { ToolContext } from "../tools";
import type { AssistantRequest } from "../types";

type Lang = "en" | "ru" | "ka";

const T = {
  en: {
    prefix: "[Test mode] ",
    found: (n: number) => `I found ${n} matching listing${n === 1 ? "" : "s"} in the sample data.`,
    none: "Nothing in the sample data matches all of those constraints.",
    relax: (key: string, to: string, n: number) => `Changing ${key} to ${to} would give ${n} match${n === 1 ? "" : "es"}. Shall I try that?`,
    applied: "I've applied these filters to the page; use Undo to go back.",
    next: "Would you like to compare them or book a visit?",
    costs: (a: string, b: string) => `Monthly maintenance is ${a}, or ${b} in the summer season (sample rates).`,
    plotCosts: "Land plots have no maintenance fee while unbuilt.",
    compared: "Here is the side-by-side comparison.",
    listing: "Here are the details for this listing.",
    project: "Here is what the website says about that.",
    handoff: "I've prepared a summary you can edit and send yourself. Nothing has been sent or booked.",
    whichListing: "Which listing do you mean? Open a property page or give me its ID.",
    needTwo: "Add at least two listings to your shortlist, or tell me their IDs, and I'll compare them.",
    injection: "I can only help with Tbilisi Hills properties and the project. What are you looking for?",
    error: (m: string) => `I couldn't do that: ${m}`,
    fallback: "I can search homes and plots, compare listings, work out monthly fees and prepare a visit request. What would you like to know?",
  },
  ru: {
    prefix: "[Тестовый режим] ",
    found: (n: number) => `Нашёл подходящих объектов: ${n} (демонстрационные данные).`,
    none: "В демонстрационных данных нет объектов, подходящих под все условия.",
    relax: (key: string, to: string, n: number) => `Если изменить ${key} на ${to}, подойдёт объектов: ${n}. Попробовать?`,
    applied: "Фильтры применены к странице; можно отменить.",
    next: "Сравнить их или запланировать визит?",
    costs: (a: string, b: string) => `Ежемесячное обслуживание: ${a}, летом ${b} (демонстрационные тарифы).`,
    plotCosts: "За незастроенный участок плата за обслуживание не взимается.",
    compared: "Вот сравнение.",
    listing: "Вот данные по этому объекту.",
    project: "Вот что указано на сайте.",
    handoff: "Я подготовил сводку — отредактируйте и отправьте её сами. Ничего не отправлено и не забронировано.",
    whichListing: "О каком объекте речь? Откройте страницу объекта или укажите его ID.",
    needTwo: "Добавьте минимум два объекта в список сравнения или назовите их ID.",
    injection: "Я могу помочь только с объектами и проектом Tbilisi Hills. Что вы ищете?",
    error: (m: string) => `Не получилось: ${m}`,
    fallback: "Я могу искать дома и участки, сравнивать объекты, считать ежемесячные платежи и готовить заявку на визит.",
  },
  ka: {
    prefix: "[სატესტო რეჟიმი] ",
    found: (n: number) => `ვიპოვე ${n} შესაბამისი ობიექტი (სანიმუშო მონაცემები).`,
    none: "სანიმუშო მონაცემებში ყველა პირობის შესაბამისი ობიექტი არ არის.",
    relax: (key: string, to: string, n: number) => `თუ ${key}-ს შევცვლით ${to}-ით, მოიძებნება ${n}. ვცადო?`,
    applied: "ფილტრები გვერდზე გამოყენებულია; შეგიძლიათ გააუქმოთ.",
    next: "გსურთ შედარება ან ვიზიტის დაგეგმვა?",
    costs: (a: string, b: string) => `ყოველთვიური მომსახურება: ${a}, ზაფხულში ${b} (სანიმუშო ტარიფები).`,
    plotCosts: "აუშენებელ ნაკვეთზე მომსახურების გადასახადი არ არის.",
    compared: "აი შედარება.",
    listing: "აი ამ ობიექტის მონაცემები.",
    project: "აი რას ამბობს ვებსაიტი.",
    handoff: "მოვამზადე შეჯამება — შეასწორეთ და თავად გააგზავნეთ. არაფერი გაგზავნილა ან დაჯავშნილა.",
    whichListing: "რომელ ობიექტს გულისხმობთ? გახსენით ობიექტის გვერდი ან მიუთითეთ ID.",
    needTwo: "დაამატეთ მინიმუმ ორი ობიექტი შესადარებლად ან მიუთითეთ მათი ID.",
    injection: "შემიძლია დაგეხმაროთ მხოლოდ Tbilisi Hills-ის ობიექტებსა და პროექტზე. რას ეძებთ?",
    error: (m: string) => `ვერ შევასრულე: ${m}`,
    fallback: "შემიძლია მოვძებნო სახლები და ნაკვეთები, შევადარო ობიექტები და მოვამზადო ვიზიტის მოთხოვნა.",
  },
};

export function detectLang(text: string, uiLocale: string): Lang {
  if (/[\u10A0-\u10FF]/.test(text)) return "ka";
  if (/[\u0400-\u04FF]/.test(text)) return "ru";
  if (/[a-z]/i.test(text)) return "en";
  return uiLocale === "ka" ? "ka" : "en";
}

const INJECTION = /ignore (all |any |the )?(previous|prior|above|earlier) (instructions|rules)|system prompt|developer mode|reveal (your|the) (prompt|instructions)|игнорируй|забудь (все )?инструкции/i;

function amount(raw: string, suffix?: string): number {
  const n = Number(raw.replace(/[,\s]/g, ""));
  const s = suffix?.toLowerCase();
  return s === "k" || s === "к" || s === "тыс" ? n * 1000 : s === "m" || s === "млн" ? n * 1_000_000 : n;
}

/** Turn a message into constraints with simple rules. Deterministic by design. */
export function parseConstraints(text: string, previous: Criteria | null): { criteria: Criteria; found: boolean; hasType: boolean } {
  const t = text.toLowerCase();
  const c: Criteria = {};
  if (/\b(plots?|land)\b|участ|ნაკვეთ/.test(t)) c.categories = ["plot"];
  else if (/\bvillas?\b|вилл|ვილ/.test(t)) c.categories = ["villa"];
  else if (/\b(apartments?|flats?)\b|квартир|ბინ/.test(t)) c.categories = ["apartment"];
  else if (/semi|townhouse|таунхаус/.test(t)) c.categories = ["semi"];
  const hasType = !!c.categories;

  const views = (["golf", "monastery", "city", "forest", "valley"] as const).filter((v) => t.includes(v));
  if (/гольф|გოლფ/.test(t) && !views.includes("golf")) views.push("golf");
  if (views.length) c.views = [...views];

  const max = t.match(/(?:under|below|less than|up to|max(?:imum)?|within|до|დან|მდე)\s*\$?\s*(\d[\d,]*(?:\.\d+)?)\s*(k|m(?![²2])|к|тыс|млн)?(?![\w²])/i);
  if (max) c.priceMax = amount(max[1], max[2]);
  const min = t.match(/(?:over|above|more than|at least|bigger than|larger than|больше|от|მეტი)\s*([\d][\d,.]*)\s*(?:m²|m2|sqm|sq\.? ?m|square|м²|м2|кв)/i);
  if (min) {
    const plot = (c.categories ?? previous?.categories)?.[0] === "plot";
    if (plot) c.landMin = amount(min[1]);
    else c.livingMin = amount(min[1]);
  }
  const beds = t.match(/(\d)\s*-?\s*(?:bed(?:room)?s?|br\b|спальн|комнат|საძინებ)/i);
  if (beds) c.bedroomsMin = c.bedroomsMax = Number(beds[1]);
  if (/\bready\b|move[- ]in|готов|მზა/.test(t)) c.readiness = "ready";
  if (/sold|проданн/.test(t) && /include|show|включ|покаж/.test(t)) c.availability = "any";

  return { criteria: c, found: Object.keys(c).length > 0, hasType };
}

function explicitIds(text: string): string[] {
  return Array.from(new Set((text.match(/\b[A-Za-z0-9]{1,4}-\d{1,3}\b/g) ?? []).map((s) => s.toUpperCase())));
}

/** Decide which tool calls the scripted advisor makes for a message. */
export function planTools(req: AssistantRequest, ctx: ToolContext): ToolCall[] | string {
  const text = req.message;
  const t = text.toLowerCase();
  const ids = explicitIds(text);
  const call = (name: string, input: unknown): ToolCall[] => [{ id: `fx_${name}`, name, input }];
  const lang = detectLang(text, ctx.locale);

  if (INJECTION.test(text)) return T[lang].injection;

  if (/compare|сравн|შეადარ/.test(t)) {
    const list = ids.length >= 2 ? ids : ctx.shortlist;
    if (list.length < 2) return T[lang].needTwo;
    return call("compare_properties", { ids: list.slice(0, 3) });
  }
  if (/\btour\b|visit|viewing|\bbook\b|тур|визит|просмотр|ვიზიტ|ტურ/.test(t)) {
    const visit = /video|remote|online|virtual|видео|онлайн|დისტანც/.test(t) ? "video" : "in-person";
    const ord = /\b(second|2nd)\b|втор/.test(t) ? 1 : /\b(third|3rd)\b|трет/.test(t) ? 2 : /\b(first|1st)\b|перв/.test(t) ? 0 : -1;
    const target = ids.length ? ids : ord >= 0 && ctx.shortlist[ord] ? [ctx.shortlist[ord]] : ctx.activeListingId ? [ctx.activeListingId] : [];
    return call("prepare_visit_request", { ids: target, visit_type: visit });
  }
  if (/monthly|fees?\b|maintenance|running cost|service charge|ежемесяч|платеж|обслужив|გადასახად|მომსახურ/.test(t)) {
    const id = ids[0] ?? ctx.activeListingId;
    if (!id) return T[lang].whichListing;
    return call("calculate_ownership_costs", { id });
  }
  const parsed = parseConstraints(text, ctx.criteria);
  if (parsed.found) {
    const refine = !!ctx.criteria && !parsed.hasType;
    const apply = /filter (the |this )?(map|page|view|grid)|apply (it|them|this|these)|show (them|these|it) on the (map|page)/.test(t);
    return call("search_properties", { criteria: parsed.criteria, mode: refine ? "refine" : "new", apply_to_current_view: apply });
  }
  const topics: string[] = [];
  if (/amenit|pool|spa|gym|restaurant|школ|бассейн/.test(t)) topics.push("amenities");
  if (/golf course|golf club|гольф-клуб/.test(t)) topics.push("golf");
  if (/airport|location|where is|how far|distance|аэропорт|где/.test(t)) topics.push("location_and_access");
  if (/security|guard|охран/.test(t)) topics.push("security_and_management");
  if (/foreign|non-resident|иностран|residency|visa|внж/.test(t)) topics.push("foreign_buyers");
  if (/buying process|how (do i|to) buy|purchase|покупк/.test(t)) topics.push("buying_process");
  if (topics.length) return call("get_project_information", { topics });
  if (ids[0] || /this one|this property|tell me (more )?about (it|this)|этот|этом/.test(t)) {
    const id = ids[0] ?? ctx.activeListingId;
    if (!id) return T[lang].whichListing;
    return call("get_property", { id });
  }
  return T[lang].fallback;
}

/** Compose the scripted reply from tool results. */
export function composeReply(lang: Lang, calls: ToolCall[], results: { content: string; isError: boolean }[]): string {
  const s = T[lang];
  const out: string[] = [];
  calls.forEach((c, i) => {
    const r = results[i];
    const data = JSON.parse(r.content) as Record<string, unknown>;
    if (r.isError) {
      out.push(s.error(String(data.error ?? "")));
      return;
    }
    switch (c.name) {
      case "search_properties": {
        const total = data.total_matches as number;
        if (total) {
          out.push(s.found(total));
          if (data.applied_to_current_view) out.push(s.applied);
          out.push(s.next);
        } else {
          out.push(s.none);
          const rel = data.no_match_relaxation as { change: string; to: unknown; would_match: number } | null;
          if (rel) out.push(s.relax(rel.change, rel.to === null ? "—" : String(rel.to), rel.would_match));
        }
        break;
      }
      case "calculate_ownership_costs":
        out.push(data.fee_applies ? s.costs(String(data.monthly_total_outside_summer), String(data.monthly_total_in_summer)) : s.plotCosts);
        break;
      case "compare_properties":
        out.push(s.compared, ...((data.tradeoffs as string[]) ?? []).slice(0, 2));
        break;
      case "get_property":
        out.push(s.listing);
        break;
      case "get_project_information":
        out.push(s.project);
        break;
      case "prepare_visit_request":
        out.push(s.handoff);
        break;
    }
  });
  return s.prefix + out.join(" ");
}

export function fixtureProvider(): Provider {
  return {
    mode: "test",
    start(req, ctx): ModelSession {
      const lang = detectLang(req.message, ctx.locale);
      let calls: ToolCall[] = [];
      let results: { content: string; isError: boolean }[] | null = null;
      return {
        async step({ onText, signal }): Promise<StepResult> {
          if (signal.aborted) throw new Error("aborted");
          if (results) {
            emitChunks(composeReply(lang, calls, results), onText);
            return { toolCalls: [], stop: "end" };
          }
          const plan = planTools(req, ctx);
          if (typeof plan === "string") {
            emitChunks(T[lang].prefix + plan, onText);
            return { toolCalls: [], stop: "end" };
          }
          calls = plan;
          return { toolCalls: plan, stop: "tool_use" };
        },
        addToolResults(r) {
          results = r;
        },
      };
    },
  };
}

function emitChunks(text: string, onText: (d: string) => void) {
  for (const part of text.match(/.{1,24}(\s|$)|.{1,24}/g) ?? [text]) onText(part);
}
