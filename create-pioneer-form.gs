/**
 * Creates the Maani Pioneers discovery form and its linked response sheet.
 *
 * How to use:
 * 1. Go to https://script.google.com and click "New project".
 * 2. Delete everything in the editor, paste this whole file, and save.
 * 3. Choose createPioneerForm in the toolbar and click Run. Approve the permissions.
 * 4. Open View → Logs (or the Execution log) to copy the form links.
 *
 * The form deliberately does NOT describe the new app (no pitching during discovery).
 */
function createPioneerForm() {
  var LANGUAGES = [
    'Bangla / Bengali', 'Urdu', 'Malay', 'Indonesian', 'Hindi', 'Turkish',
    'Somali', 'Swahili', 'French', 'English', 'Arabic'
  ];

  var form = FormApp.create('Maani Pioneers: your journey with the Quran (5 min)');
  form.setDescription(
    'Assalamu alaikum! As a Maani pioneer, your input shapes what we build next.\n\n' +
    'This takes about 5 minutes. Honest answers help most, and there are no right or wrong answers.\n' +
    'You can answer the written questions in any language you like.'
  );
  form.setConfirmationMessage(
    'JazakAllahu khayran! Your answers really help. ' +
    'If you said yes to a short call, we will message you this week, in sha Allah.'
  );
  form.setAllowResponseEdits(false);
  form.setShowLinkToRespondAgain(false);

  // ---- 1. About you ----
  form.addSectionHeaderItem().setTitle('1. About you');

  form.addTextItem()
    .setTitle('Your name')
    .setHelpText('So we can follow up if you would like to talk. Optional.');

  form.addMultipleChoiceItem()
    .setTitle('What is your first language?')
    .setChoiceValues(LANGUAGES)
    .showOtherOption(true)
    .setRequired(true);

  form.addMultipleChoiceItem()
    .setTitle('Which language do you read most comfortably?')
    .setHelpText('This could be different from your first language.')
    .setChoiceValues(LANGUAGES)
    .showOtherOption(true)
    .setRequired(true);

  form.addTextItem()
    .setTitle('Which country do you live in?')
    .setRequired(true);

  form.addScaleItem()
    .setTitle('How comfortable are you learning from material in English?')
    .setBounds(1, 5)
    .setLabels('Very hard for me', 'Completely comfortable')
    .setRequired(true);

  form.addMultipleChoiceItem()
    .setTitle('How often do you read or recite the Quran?')
    .setChoiceValues(['Daily', 'A few times a week', 'Weekly', 'Rarely'])
    .setRequired(true);

  // ---- 2. Understanding ----
  form.addSectionHeaderItem().setTitle('2. Understanding what you recite');

  form.addMultipleChoiceItem()
    .setTitle('When you recite Al-Fatiha and the surahs you know in salah, how much do you understand?')
    .setChoiceValues([
      'Nothing',
      'A few words',
      'The general meaning',
      'Most of it, word by word'
    ])
    .setRequired(true);

  form.addParagraphTextItem()
    .setTitle('Think of the last time you wanted to understand a verse. What did you do?')
    .setHelpText('For example: read a translation, asked someone, watched a video, used an app, or nothing.')
    .setRequired(true);

  // ---- 3. Learning Arabic ----
  form.addSectionHeaderItem().setTitle('3. Learning Arabic');

  form.addMultipleChoiceItem()
    .setTitle('Have you ever tried to learn Arabic, or to understand the Quran in Arabic?')
    .setChoiceValues([
      'Yes, and I stopped',
      'Yes, and I am still learning',
      'No, never tried'
    ])
    .setRequired(true);

  form.addParagraphTextItem()
    .setTitle('If yes: what did you use, which language was it taught in, and how far did you get?')
    .setHelpText('For example: a course, app, teacher, YouTube, Bayyinah, a madrasa...');

  form.addParagraphTextItem()
    .setTitle('If yes: what made you stop, or what keeps you going?')
    .setHelpText('Be as honest as you like.');

  form.addMultipleChoiceItem()
    .setTitle('Have you used or heard of Bayyinah Arabic, or other Bayyinah courses?')
    .setChoiceValues(['I have used it', 'I have heard of it', 'No'])
    .setRequired(true);

  form.addParagraphTextItem()
    .setTitle('If you have used it: what did you like, and what was missing for you?');

  // ---- 4. What matters to you ----
  form.addSectionHeaderItem().setTitle('4. What matters to you');

  var STATEMENTS = [
    'Understanding what I am saying in my own salah',
    'Understanding the imam in jumu\'ah or taraweeh',
    'Understanding WHY Allah chose a particular word or form, not just what it means',
    'Learning Arabic properly (grammar, word patterns), not just vocabulary',
    'Learning from material in my own language, not English',
    'Getting my questions answered when I am stuck on a lesson',
    'Sticking with learning instead of starting and stopping'
  ];
  var SCALE = ['1', '2', '3', '4', '5'];

  form.addGridItem()
    .setTitle('How IMPORTANT is each of these to you?')
    .setHelpText('1 = not important at all, 5 = extremely important')
    .setRows(STATEMENTS)
    .setColumns(SCALE)
    .setRequired(true);

  form.addGridItem()
    .setTitle('How well can you do each of these TODAY?')
    .setHelpText('1 = not at all, 5 = completely')
    .setRows(STATEMENTS)
    .setColumns(SCALE)
    .setRequired(true);

  // ---- 5. Follow-up ----
  form.addSectionHeaderItem().setTitle('5. One last thing');

  form.addMultipleChoiceItem()
    .setTitle('Could we talk for 10 minutes this week?')
    .setChoiceValues(['Yes', 'No'])
    .setRequired(true);

  form.addTextItem()
    .setTitle('If yes: your WhatsApp number or email')
    .setHelpText('Include your country code for WhatsApp.');

  // ---- Response sheet ----
  var sheet = SpreadsheetApp.create('Maani Pioneers: discovery responses');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, sheet.getId());

  // Newer Google Forms may create forms unpublished; publish if this method exists.
  if (typeof form.setPublished === 'function') {
    form.setPublished(true);
  }

  Logger.log('Share this link with pioneers: ' + form.getPublishedUrl());
  Logger.log('Edit the form here:            ' + form.getEditUrl());
  Logger.log('Responses sheet:               ' + sheet.getUrl());
}
