-- Erfundene Ausschreibungen für die Demo-Suche (keine echten Vergaben)
INSERT INTO tenders (id, company_id, title, description, location, postal_code, distance_km, source, buyer, cpv_codes, status, interest, match_score, deadline)
SELECT gen_random_uuid(), c.id, t.title, t.descr, t.loc, t.plz, t.dist, t.src, t.buyer, '45331000, 45332000', 'NEW', 'UNREVIEWED', t.score, now() + (t.days || ' days')::interval
FROM companies c, (VALUES
 ('Neubau Kita Sonnenweg – Heizung, Sanitär, Lüftung', 'Neubau einer viergruppigen Kindertagesstätte: Wärmeerzeugung, Heizkörper, Sanitärinstallation und Wohnraumlüftung mit WRG.', 'Beispielhausen', '12346', 12.0, 'oeffentlichevergabe', 'Gemeinde Beispielhausen', 88, 18),
 ('Sanierung Sporthalle – Lüftungsanlage', 'Erneuerung der RLT-Anlage einer Zweifeldsporthalle inkl. Regelung.', 'Musterdorf', '12350', 27.0, 'ted', 'Landkreis Musterland', 74, 25),
 ('Erweiterung Feuerwehrhaus – Sanitär und Heizung', 'Anbau mit Umkleiden und Duschen, Anbindung an die bestehende Heizungsanlage.', 'Beispielstadt', '12360', 41.0, 'bund_rss', 'Stadt Beispielstadt', 69, 32)
) AS t(title, descr, loc, plz, dist, src, buyer, score, days)
WHERE c.name = 'Demo TGA GmbH';
