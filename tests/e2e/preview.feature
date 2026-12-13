Feature: Preview my test

  Scenario Outline: An author takes and grades a preview without recording an attempt
    Given I use a <screen> screen
    And I am logged in as <actor>
    And I open the <kind> editor for a gradable preview draft
    When I open Preview from the editor
    Then I see the Preview banner
    And I should see question 1 of 3 with its options
    When I choose "Mercury"
    And I click the button "Next"
    Then I should see question 2 of 3 with its options
    When I choose "No 2"
    Then I should see the progress "2 of 3 answered"
    And the page should not scroll horizontally
    When I click the button "Submit"
    And I click "Confirm" in the dialog
    Then the preview result shows 2 points
    And the preview leaves history and test attempts unchanged
    When I leave the preview
    Then I am back in the same editor

    Examples:
      | screen  | actor            | kind     |
      | phone   | a student        | custom   |
      | desktop | an administrator | official |

  Scenario: Only incomplete questions are highlighted and the author can exit before submitting
    Given I am logged in as a student
    And I open the custom editor for an incomplete preview draft
    When I open Preview from the editor
    Then only questions 2 and 3 are marked incomplete in the question list
    When I go to question 2 from the question list
    Then the current question is marked incomplete
    When I go to question 3 from the question list
    Then the current question is marked incomplete
    When I leave the preview
    Then I am back in the same editor
    And the preview leaves history and test attempts unchanged
