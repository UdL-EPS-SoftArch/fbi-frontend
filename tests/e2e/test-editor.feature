@test-editor
Feature: Manage test questions

  Scenario: An author adds, edits and deletes draft questions
    Given I use a phone screen
    And I am logged in as a student
    And I open the custom test editor with two questions
    When I click the button "Add question"
    And I save the question statement "Third question"
    Then question 3 is "Third question" and scores 1
    When I edit question 3
    And I save the question statement "Updated question"
    And I delete question 2
    And I click the button "Delete question"
    Then question 2 is "Updated question" and scores 1
    And the question list fits on the screen
    When I click the button "Save draft"
    Then I see the draft save confirmation
    When I reload the page
    Then question 1 is "First question" and scores 1
    And question 2 is "Updated question" and scores 1
    And the editor has 2 questions

  Scenario: An administrator adds, edits and deletes official questions
    Given I use a desktop screen
    And I am logged in as an administrator
    And I open the official test editor with two questions
    When I click the button "Add question"
    And I save the question statement "Third question"
    Then question 3 is "Third question" and scores 1
    When I edit question 3
    And I save the question statement "Updated question"
    And I delete question 2
    And I click the button "Delete question"
    Then question 2 is "Updated question" and scores 1
    And the question list fits on the screen
    When I reload the page
    Then question 1 is "First question" and scores 1
    And question 2 is "Updated question" and scores 1
    And the editor has 2 questions

  Scenario: Blank statements are rejected in both forms
    Given I am logged in as a student
    And I open the custom test editor with two questions
    When I click the button "Add question"
    And I save the question statement ""
    Then the question statement field shows "Enter a question statement"
    When I cancel the question form
    And I edit question 1
    And I save the question statement "   "
    Then the question statement field shows "Enter a question statement"
    When I reload the page
    Then the editor has 2 questions
    And question 1 is "First question" and scores 1

  Scenario Outline: A stale edit preserves the other editor's statement
    Given I am logged in as an administrator
    And I open the official test editor with two questions
    When I edit question 1
    And another editor saves "Other editor's question" before my save receives <status>
    And I save the question statement "My stale question"
    Then I should see "This test was changed by someone else – reload"
    When I click the button "Reload"
    Then question 1 is "Other editor's question" and scores 1

    Examples:
      | status |
      | 409    |
      | 412    |

  @answer-key
  Scenario: A custom test author reviews a key with a missing answer on a phone
    Given I use a phone screen
    And I am logged in as a student
    And a custom test has a saved answer key
    When I open the answer key test editor
    And I select the editor tab "Answer key"
    Then the answer key shows "First question" with "Correct choice" and 3 points
    And the answer key shows "Second question" with "No correct answer" and 2 points
    And the answer key shows a maximum of 5 points

  @answer-key
  Scenario: An administrator reviews an annulled question and saves a score change
    Given I use a desktop screen
    And I am logged in as an administrator
    And an official test has a saved answer key
    When I open the answer key test editor
    And I change the first question's "score" to "7"
    And I select the editor tab "Answer key"
    Then the answer key shows "Publication question 1" with "Correct choice" and 3 points
    And the answer key shows "Second question" with "Annulled" and 0 points
    And the answer key shows a maximum of 3 points
    When I select the editor tab "Edit"
    And I save the official test edits
    And I should see "Changes saved."
    And I select the editor tab "Answer key"
    Then the answer key shows "Publication question 1" with "Correct choice" and 7 points
    And the answer key shows a maximum of 7 points

  @answer-key
  Scenario Outline: An editor link does not reveal the key to another user
    Given I am logged in as <actor>
    And <test> test has a saved answer key
    When I open the answer key test editor
    Then I should see "Not authorized"
    And the answer key tab is unavailable

    Examples:
      | actor            | test        |
      | an administrator | a custom    |
      | a student        | an official |

  @answer-key
  Scenario: A visitor following a custom editor link is asked to sign in
    Given I am a visitor
    And a custom test has a saved answer key
    When I open the answer key test editor
    Then the login is shown for the answer key editor
    And the answer key tab is unavailable

  @answer-options
  Scenario Outline: An author saves ordered options and one correct answer
    Given I use a <screen> screen
    And I am logged in as <actor>
    And I open the <kind> test editor with two questions
    When I add answer option "Alpha" to question 1
    And I add answer option "Beta" to question 1
    And I add answer option "Gamma" to question 1
    And I add answer option "Delta" to question 1
    And I rename answer option "Beta" in question 1 to "Updated beta"
    And I remove answer option "Gamma" from question 1
    And I mark answer option "Alpha" correct in question 1
    Then question 1 has only "Alpha" marked correct
    When I mark answer option "Delta" correct in question 1
    Then question 1 has only "Delta" marked correct
    And the question list fits on the screen
    When I click the button "<save>"
    Then I should see "<confirmation>"
    When I reload the page
    Then question 1 has answer options "Alpha, Updated beta, Delta" in order
    And question 1 has only "Delta" marked correct

    Examples:
      | screen  | actor            | kind     | save         | confirmation   |
      | phone   | a student        | custom   | Save draft   | Draft saved.   |
      | desktop | an administrator | official | Save changes | Changes saved. |

  @answer-options
  Scenario: An author sees duplicate options flagged on add and edit
    Given I am logged in as a student
    And I open a custom draft with saved answer options
    When I add answer option "Alpha" to question 1
    Then the answer option field shows "Duplicate answer option"
    When I cancel the answer option form
    And I rename answer option "Beta" in question 1 to " alpha "
    Then the answer option field shows "Duplicate answer option"
    When I cancel the answer option form
    And I reload the page
    Then question 1 has answer options "Alpha, Beta, Gamma" in order

  @answer-options
  Scenario: A student saves a draft after removing its correct answer
    Given I use a phone screen
    And I am logged in as a student
    And I open a custom draft with saved answer options
    When I remove answer option "Alpha" from question 1
    Then question 1 is highlighted as incomplete
    When I click the button "Save draft"
    Then I see the draft save confirmation
    When I reload the page
    Then question 1 has answer options "Beta, Gamma" in order
    And question 1 has no correct option selected
    And question 1 is highlighted as incomplete

  @answer-options
  @publication-checklist
  Scenario: An official draft without a correct answer cannot be published
    Given I am logged in as an administrator
    And a complete official draft without a recorded review
    And I open that official draft with a third option in its first question
    When I remove answer option "First option" from question 1
    And I save the official test edits
    Then I should see "Changes saved."
    When I reload the page
    Then question 1 is highlighted as incomplete
    And question 1 has answer options "Second option, Third option" in order
    And question 1 has no correct option selected
    When I visit "/admin"
    And I open "Official tests" from the administration sidebar
    And I open the official draft's subject
    And I publish the official test
    And I confirm official publication
    Then the official publication checklist should show:
      | Question 1 has no correct answer |
    And the official test should be "Draft"

  @answer-options
  Scenario: An author updates the options of a published custom test
    Given I am logged in as a student
    And my published custom test has 0 submitted attempts and 0 in progress
    When I open the custom test editor directly
    And I add answer option "Third option" to question 1
    And I remove answer option "First option" from question 1
    And I click the button "Save changes"
    Then I should see "Choose a correct answer before saving changes to a published test."
    When I mark answer option "Third option" correct in question 1
    And I click the button "Save changes"
    And I edit the custom test
    Then question 1 has answer options "Second option, Third option" in order
    And question 1 has only "Third option" marked correct

  @question-scores
  Scenario Outline: An author assigns question scores and sees the maximum before saving
    Given I use a <screen> screen
    And I am logged in as <actor>
    And I open the <kind> test editor with two questions
    Then the editor shows a maximum score of 2
    When I click the button "Add question"
    And I save the question statement "Third question"
    Then the score input for question 3 has value "1"
    And the editor shows a maximum score of 3
    When I set the score for question 3 to "4"
    And I set the score for question 2 to "0"
    Then the editor shows a maximum score of 5
    And question 2 is labelled "Not scored"
    And the question list fits on the screen
    And the saved <kind> test has a maximum score of <saved before edit>
    When I click the button "<save>"
    Then I should see "<confirmation>"
    And the saved <kind> test has a maximum score of 5
    When I reload the page
    Then the score input for question 3 has value "4"
    And the score input for question 2 has value "0"
    And question 2 is labelled "Not scored"
    And the editor shows a maximum score of 5

    Examples:
      | screen  | actor            | kind     | save         | confirmation   | saved before edit |
      | phone   | a student        | custom   | Save draft   | Draft saved.   | 2                 |
      | desktop | an administrator | official | Save changes | Changes saved. | 3                 |

  @question-scores
  Scenario Outline: An invalid score cannot be saved
    Given I am logged in as <actor>
    And I open the <kind> test editor with two questions
    Then the score input for question 1 has value "1"
    When I set the score for question 1 to "<score>"
    And I click the button "<save>"
    Then the score input for question 1 shows a whole-number error
    And the editor shows a maximum score of 2
    And the saved <kind> test has a maximum score of 2
    When I reload the page
    Then the score input for question 1 has value "1"

    Examples:
      | actor            | kind     | save         | score |
      | a student        | custom   | Save draft   | -1    |
      | a student        | custom   | Save draft   | 1.5   |
      | a student        | custom   | Save draft   |       |
      | an administrator | official | Save changes | -1    |
      | an administrator | official | Save changes | 1.5   |
      | an administrator | official | Save changes |       |

  @question-scores
  Scenario Outline: An author can save the largest supported maximum score
    Given I am logged in as <actor>
    And I open the <kind> test editor with two questions
    Then the score input for question 1 has value "1"
    When I set the score for question 1 to "2147483647"
    Then I should see "The maximum score must be 2,147,483,647 or less."
    When I click the button "<save>"
    Then the saved <kind> test has a maximum score of 2
    When I set the score for question 2 to "0"
    Then the editor shows a maximum score of 2147483647
    When I click the button "<save>"
    Then I should see "<confirmation>"
    And the saved <kind> test has a maximum score of 2147483647

    Examples:
      | actor            | kind     | save         | confirmation   |
      | a student        | custom   | Save draft   | Draft saved.   |
      | an administrator | official | Save changes | Changes saved. |

  @question-scores
  Scenario: A student's score change preserves a submitted attempt
    Given I use a phone screen
    And I am logged in as a student
    And my published custom test has 1 submitted attempts and 0 in progress
    When I open the custom test editor directly
    Then I should see "1 attempt exists; past scores won't change"
    And the score input for question 1 has value "1"
    When I set the score for question 1 to "3"
    Then the editor shows a maximum score of 7
    When I click the button "Save changes"
    And I edit the custom test
    Then the score input for question 1 has value "3"
    And the saved custom test has a maximum score of 7
    And the submitted attempts keep their saved scores

  @question-scores
  Scenario: An administrator's score change preserves a submitted attempt
    Given I use a desktop screen
    And I am logged in as an administrator
    And a published official test with 1 submitted attempts and 0 in progress
    When I open the official test editor directly
    Then the editor should warn about 1 submitted attempts
    And the score input for question 1 has value "1"
    When I change the first question's "score" to "3"
    Then the editor shows a maximum score of 7
    When I save the official test edits
    Then the official edit confirmation should warn about 1 submitted attempts
    When I confirm the official test edits
    Then I should see "Changes saved."
    And the first question's saved "score" should be "3"
    And the saved official test has a maximum score of 7
    And the submitted official attempts keep their saved scores

  @question-reorder
  Scenario: A student reorders a draft using the keyboard on a phone
    Given I use a phone screen
    And I am logged in as a student
    And I open the custom test editor with two questions
    When I click the button "Add question"
    And I save the question statement "Third question"
    Then question 3 is "Third question" and scores 1
    And the first and last questions cannot move beyond the list
    When I use Tab and Enter to move question 3 up
    Then question 2 is "Third question" and scores 1
    And the move up button for question 2 has focus
    When I use Tab and Space to move question 2 down
    Then question 3 is "Third question" and scores 1
    When I use Tab and Enter to move question 3 up
    Then the question list fits on the screen
    When I click the button "Save draft"
    Then I see the draft save confirmation
    When I reload the page
    Then question 1 is "First question" and scores 1
    And question 2 is "Third question" and scores 1
    And question 3 is "Second question" and scores 1

  @question-reorder
  Scenario Outline: An author saves a new order that students take
    Given I use a desktop screen
    And <fixture>
    And I am logged in as <actor>
    When I open the <kind> editor for the test to take
    And I move question 2 up
    Then question 1 is "Take question 2" and scores 1
    When I move question 2 down
    Then question 2 is "Take question 3" and scores 1
    And question 3 is "Which planet is closest to the Sun?" and scores 1
    And the question list fits on the screen
    When I click the button "Save changes"
    And <saved>
    And I open the <kind> editor for the test to take
    Then question 1 is "Take question 2" and scores 1
    And question 2 is "Take question 3" and scores 1
    And I am logged in as a student
    When the student has started the test
    Then I see "Take question 2" as question 1 of 5
    When I go to question 2 from the question list
    Then I see "Take question 3" as question 2 of 5

    Examples:
      | fixture                                          | actor            | kind     | saved                           |
      | a published custom test with 5 questions by "demo" | a student        | custom   | I see the saved test detail     |
      | a published official test with 5 questions        | an administrator | official | I should see "Changes saved."  |

  @question-reorder
  Scenario: Reordering an official test preserves an in-progress attempt
    Given a published official test with 5 questions
    And I am logged in as a student
    And the student has started the test
    And I am logged in as an administrator
    When I open the official editor for the test to take
    And I move question 2 up
    And I save the official test edits
    Then I should see "Changes saved."
    When I am logged in as a student
    And I open the take page of the test
    Then I see "Which planet is closest to the Sun?" as question 1 of 5
