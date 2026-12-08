# DG – Test Textverarbeitung

## Freigegebene Anforderungen
- Word-ähnliches Menüband; Zwischenablage, Schrift, Absatz, Formatvorlagen, Suchen/Ersetzen, Tabellen, Bilder, Layout, Kopf-/Fußzeilen.
- Anmeldung: Name, Klasse, Datum; offener Schülerzugang, zentraler Prüfungsstart.
- Seite 1 schreibgeschützt, ab Seite 2 bearbeitbar.
- Timer serverseitig: Standard 20 Minuten, orange ab 5, rot ab 2, Sperre bei 0. Konfigurierbar; individuelle Zusatzzeit, protokollierte Änderungen.
- Automatische Zwischensicherung und Sicherung bei Ablauf, manuelle Abgabe ohne nachträgliche Bearbeitung.
- Geschützter Lehrerbereich zur Testverwaltung und PDF-Ausgabe von Aufgaben und Ergebnis.
- Privates Repository; keine Schülerdaten oder Geheimnisse in Git.

## Architektur (geplant)
React, TypeScript, Vite, Tiptap; Supabase Auth, PostgreSQL, Storage und serverseitige Prüfungslogik. Frontend-Hosting noch offen. Serverseitige PDF-Erstellung noch zu evaluieren.

## Status
Phase 02: Initialisierung. Noch keine produktive Anwendung. Schulische Datenschutzfreigabe und Hostingprüfung vor Nutzung mit echten Schülerdaten erforderlich. Offener Schülerzugang erfordert Schutz gegen fremde Abgaben und Missbrauch.
