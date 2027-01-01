// The settings you're most likely to want to change.

/** Seconds to read a prompt before the clock starts, and then to answer it. */
export const READING_SECONDS = 3;
export const ANSWER_SECONDS = 25;

/** The day of the first prompts, which is day 0. The question bank counts from the same day. */
export const FIRST_DATE = "2026-12-16";

/**
 * What an answer can be worth, from the most common to the rarest. feedback-sheet.gs has the same names, and it
 * doesn't take a run with more than 700 points.
 */
export const TIERS = [
  {
    name: "Cub",
    pts: 10,
    note: "Half of campus said that",
    color: "#b9a894",
    square: "\u{1F7EB}", // stands for the tier in a copied result
  },
  {
    name: "Scholar",
    pts: 30,
    note: "You did the reading",
    color: "#5cb8b2",
    square: "\u{1F7E9}",
  },
  {
    name: "Rare",
    pts: 60,
    note: "Hardly anyone said that",
    color: "#f05252",
    square: "\u{1F7E5}",
  },
  {
    name: "Deep cut",
    pts: 85,
    note: "From the back of the stacks",
    color: "#b088ea",
    square: "\u{1F7EA}",
  },
  {
    name: "One in a Brunillion",
    pts: 100,
    note: "Going all the way down",
    color: "#f4b528",
    square: "\u{1F7E8}",
  },
];

/**
 * The SciLi from top to bottom. A fact is shown under the floor's name on wide screens.
 * Facts are from the library's pages and Wikipedia.
 */
export const FLOORS = [
  { number: "14", name: "Library Tech Offices", fact: "180 feet up" },
  { number: "13", name: "The Stacks" },
  { number: "12", name: "More Stacks" },
  { number: "11", name: "Map Collection" },
  { number: "10", name: "RI Innovative Policy Lab" },
  { number: "9", name: "Data and Social Science Labs" },
  { number: "8", name: "Robotics" },
  { number: "7", name: "Teaching and Learning" },
  { number: "6", name: "Language Studies" },
  { number: "5", name: "U-FLi Center" },
  { number: "4", name: "Quiet Study" },
  { number: "3", name: "Sheridan Center", fact: "The Science Center moved in here in 2010" },
  { number: "2", name: "The Mez" },
  { number: "1", name: "Lobby and Cafe", fact: "Open since 1971" },
  { number: "A", name: "Friedman Study Center", fact: "27,000 square feet of study space" },
];

/**
 * The Google Sheet that counts everyone's answers and keeps the leaderboard, feedback and ideas.
 * This is its web app address. The steps to set one up are at the top of feedback-sheet.gs.
 * brunillion-bank has the same address in api/stats.js, so change both.
 */
export const SHEET_URL =
  "https://script.google.com/macros/s/AKfycbx1-4h7FC3u0tU9LXtJRc5nI1styDVSC4QzQYsAsdHldEC0K_HZbcm5VLtFRrCB8WEcdg/exec";
