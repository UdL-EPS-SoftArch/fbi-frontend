Feature: Validate an official draft

  Background:
    Given I am logged in as an administrator
    And I open the official editor for a gradable preview draft

  Scenario Outline: Review the answers and run a preview from Validate
    Given I use a <screen> screen
    And I remember the review metrics
    When I select the editor tab "Validate"
    Then the answer key shows "Which planet is closest to the Sun?" with "Mercury" and 2 points
    And the answer key shows "Does Mars have two moons?" with "Yes 2" and 3 points
    And the answer key shows "Does Saturn have rings?" with "Yes" and 5 points
    And the answer key shows a maximum of 10 points
    When I open Preview from Validate
    Then I see the Preview banner
    And I should see question 1 of 3 with its options
    When I choose "Mercury"
    And I click the button "Submit"
    And I click "Confirm" in the dialog
    Then the preview result shows 2 points
    And the preview leaves history and test attempts unchanged
    When I leave the preview
    Then I am back in the same editor
    When I select the editor tab "Validate"
    And I click the button "Mark as validated"
    Then the editor shows the recorded validation by "admin"
    And the preview leaves history and test attempts unchanged
    And the review metrics have not changed

    Examples:
      | screen  |
      | phone   |
      | desktop |

  Scenario: Validation survives a reload and is cleared by a saved edit
    When I select the editor tab "Validate"
    And I click the button "Mark as validated"
    Then the editor shows the recorded validation by "admin"
    When I reload the page
    Then the editor shows the recorded validation by "admin"
    When I change the official test title to "Reviewed astronomy draft"
    And I save the official test edits
    Then the validation badge is cleared after saving
    When I reload the page
    Then the editor has no validation badge
