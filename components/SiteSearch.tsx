"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import Icon from "@/components/ui/Icon";
import type { AppLocale } from "@/i18n/routing";
import { buildSiteSearchIndex } from "@/lib/siteSearch";
import { searchSitePages } from "@/lib/siteSearchQuery";
import styles from "./SiteSearch.module.css";

export default function SiteSearch({ locale }: { locale: AppLocale }) {
	const t = useTranslations("site.search");
	const id = useId();
	const dialog = useRef<HTMLDialogElement>(null);
	const input = useRef<HTMLInputElement>(null);
	const opener = useRef<HTMLElement | null>(null);
	const [query, setQuery] = useState("");

	const open = useCallback((trigger?: HTMLElement) => {
		if (dialog.current?.open) return;
		opener.current =
			trigger ??
			(document.activeElement instanceof HTMLElement
				? document.activeElement
				: null);
		dialog.current?.showModal();
		input.current?.focus();
	}, []);

	useEffect(() => {
		const shortcut = (event: KeyboardEvent) => {
			if (
				(event.ctrlKey || event.metaKey) &&
				!event.altKey &&
				event.key.toLowerCase() === "k"
			) {
				event.preventDefault();
				open();
			}
		};
		document.addEventListener("keydown", shortcut);
		return () => document.removeEventListener("keydown", shortcut);
	}, [open]);

	// Queries stay in this component: no network request, persistence or analytics.
	const index = buildSiteSearchIndex(locale, (slug, field) =>
		t(`pages.${slug}.${field}`),
	);
	const results = searchSitePages(index, query);

	return (
		<>
			<button
				className={styles.trigger}
				type="button"
				onClick={(event) => open(event.currentTarget)}
				aria-label={t("open")}
				title={t("open")}
				aria-haspopup="dialog"
				aria-controls={id}
			>
				<Icon name="search" />
			</button>
			<dialog
				className={styles.dialog}
				ref={dialog}
				id={id}
				aria-labelledby={`${id}-title`}
				onClose={() => {
					setQuery("");
					opener.current?.focus();
				}}
			>
				<div className={styles.heading}>
					<h2 id={`${id}-title`}>{t("title")}</h2>
					<button type="button" onClick={() => dialog.current?.close()}>
						{t("close")}
					</button>
				</div>
				<label htmlFor={`${id}-query`}>{t("label")}</label>
				<input
					ref={input}
					id={`${id}-query`}
					type="search"
					value={query}
					onChange={(event) => setQuery(event.target.value)}
					onKeyDown={(event) => {
						// A filled search input can otherwise consume the first Escape.
						if (event.key !== "Escape") return;
						event.preventDefault();
						dialog.current?.close();
					}}
					autoComplete="off"
					maxLength={200}
				/>
				<p role="status" aria-live="polite">
					{!query.trim() ? t("empty") : t("count", { count: results.length })}
				</p>
				<ul className={styles.results}>
					{results.map((result) => (
						<li key={result.href}>
							<Link
								href={result.href}
								prefetch={false}
								onClick={() => dialog.current?.close()}
							>
								{result.title}
							</Link>
							<p>{result.description}</p>
						</li>
					))}
				</ul>
			</dialog>
		</>
	);
}
