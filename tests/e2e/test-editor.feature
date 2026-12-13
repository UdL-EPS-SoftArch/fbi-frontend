@test-editor
Feature: Manage test questions

  Scenario Outline: An author adds, edits and deletes questions
    Given I use a <screen> screen
    And I am logged in as <actor>
    And I open the <kind> test editor with two questions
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

    Examples:
      | actor             | kind     | screen  |
      | a student         | custom   | phone   |
      | an administrator  | official | desktop |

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
