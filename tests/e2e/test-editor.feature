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
