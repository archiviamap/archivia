import test from "node:test";
import assert from "node:assert/strict";
import { convert, completionYear } from "../scripts/convert.js";

test("rok ukończenia z różnych zapisów", () => {
  for (const [s, y] of [["2012–2014", 2014], ["1986 - 1993", 1993], ["1956-63", 1963], ["1907-1910, 1924-1925", 1910], ["1953, 2015 (renovation)", 1953], [" 1981", 1981], ["", null]])
    assert.equal(completionYear(s), y, s);
});

test("wiersz z Airtable staje się wpisem", () => {
  const { buildings, skipped, unused } = convert([
    { id: "rec1", fields: { Name: "Dworzec Łódź", Type: ["church", "Sacred", "Tower"], "Construction time": "2012-2016", Architect: ["A", "B"], Latitude: " 51.77", Longitude: "19.47", City: "Łódź", Walk: ["recX"], Photo: [{ id: "att1", url: "https://e/x.jpg", type: "image/jpeg" }, { id: "att2", url: "https://e/x.pdf", type: "application/pdf" }] } },
    { id: "rec2", fields: { Name: "Dworzec Łódź", Latitude: "51,7", Longitude: "19,4" } },
    { id: "rec3", fields: { Name: "Zła szerokość", Latitude: "Sigurd", Longitude: "19.4" } },
    { id: "rec4", fields: {} },
  ]);
  assert.deepEqual(buildings.map((b) => b.id), ["dworzec-lodz", "dworzec-lodz-2"]);
  assert.deepEqual(buildings[0].types, ["sacral", "Tower"]);
  assert.deepEqual(buildings[0].architects, ["A", "B"]);
  assert.equal(buildings[0].year, 2016);
  assert.equal(buildings[0].photos.length, 1);
  assert.equal(buildings[1].lat, 51.7);
  assert.deepEqual(skipped.map((s) => s.record), ["rec3", "rec4"]);
  assert.deepEqual(unused, ["Walk"]);
});
