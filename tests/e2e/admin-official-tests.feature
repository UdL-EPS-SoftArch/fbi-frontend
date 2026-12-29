Feature: Manage official tests

  Background:
    Given I am logged in as an administrator
    And I visit "/admin"

  Scenario: A reviewed official test is published publicly
    Given a complete official draft with a recorded review
    When I open "Official tests" from the administration sidebar
    And I open the official draft's subject
    Then there should be no private publication option
    When I publish the official test
    Then the official test should be "Published"
    When I reload the page
    Then the official test should be "Published"
    And the official test should be in the public catalog

  Scenario: An unreviewed official test requires confirmation on a phone
    Given I use a phone screen
    And a complete official draft without a recorded review
    When I open "Official tests" from the administration sidebar
    And I open the official draft's subject
    Then the administration sidebar should fit on the screen
    When I publish the official test
    Then I should see the unreviewed publication warning
    And there should be no private publication option
    When I cancel official publication
    Then the unreviewed publication warning should be closed
    And the publish button should have focus
    And the official test should be "Draft"
    And the official test should be absent from the public catalog
    When I publish the official test
    And I confirm official publication
    Then the official test should be "Published"
    And the official test should be in the public catalog

  @publication-checklist
  Scenario: An incomplete official test stays in draft and shows all failing rules
    Given an incomplete official draft without a recorded review
    When I open "Official tests" from the administration sidebar
    And I open the official draft's subject
    And I publish the official test
    And I track the publication response
    And I confirm official publication
    Then the checklist matches every rule returned by the server
    And the official publication checklist should show:
      | Question 1 needs at least two answer options |
      | Question 1 has no correct answer             |
    And the official test should be "Draft"
    When I follow the failure "Question 1 has no correct answer"
    Then question 1 is in view and focused
    When I reload the page
    And I visit "/admin"
    And I open "Official tests" from the administration sidebar
    And I open the official draft's subject
    Then the official test should be "Draft"
    And the official test should be absent from the public catalog

  @publication-checklist
  Scenario: An administrator checks the official draft from the phone editor
    Given I use a phone screen
    And an incomplete official draft without a recorded review
    When I open the official test editor directly
    And I request the publication results with "Publication check"
    Then the checklist matches every rule returned by the server
    When I follow the failure "Question 1 has no correct answer"
    Then question 1 is in view and focused

  @official-test-edit
  Scenario Outline: An official test without submitted attempts saves directly
    Given a published official test with 0 submitted attempts and <in progress> in progress
    When I open "Official tests" from the administration sidebar
    And I open the official test's subject
    And I edit the official test
    Then I should see no submitted attempts warning
    When I change the first question's "score" to "2"
    And I save the official test edits
    Then the first question's saved "score" should be "2"
    And I should see no official edit confirmation
    When I reload the page
    Then the first question's "score" should be "2" in the editor

    Examples:
      | in progress |
      | 0           |
      | 1           |

  @official-test-edit
  Scenario: The editor warns about submitted attempts and saves a title change directly
    Given a published official test with 2 submitted attempts and 1 in progress
    When I open "Official tests" from the administration sidebar
    And I open the official test's subject
    And I edit the official test
    Then the editor should warn about 2 submitted attempts
    When I change the official test title to "Updated official test title"
    And I save the official test edits
    Then I should see "Changes saved."
    And I should see no official edit confirmation
    When I reload the page
    Then the editor should show the official test title "Updated official test title"

  @official-test-edit
  Scenario Outline: An edit that affects grading requires confirmation
    Given I use a <screen> screen
    And a published official test with 2 submitted attempts and 1 in progress
    When I open "Official tests" from the administration sidebar
    And I open the official test's subject
    And I edit the official test
    And I change the first question's "<field>" to "<new value>"
    And I save the official test edits
    Then the official edit confirmation should warn about 2 submitted attempts
    And the first question's saved "<field>" should be "<original value>"
    When I cancel the official test edits
    Then I should see no official edit confirmation
    And the first question's saved "<field>" should be "<original value>"
    When I change the first question's "<field>" to "<new value>"
    And I save the official test edits
    And I confirm the official test edits
    Then the first question's saved "<field>" should be "<new value>"
    When I reload the page
    Then the first question's "<field>" should be "<new value>" in the editor

    Examples:
      | screen  | field          | original value | new value     |
      | phone   | score          | 1              | 2             |
      | desktop | correct answer | First option   | Second option |

  @official-test-edit
  Scenario Outline: A conflicting edit asks the administrator to reload
    Given a published official test with 0 submitted attempts and 0 in progress
    When I open "Official tests" from the administration sidebar
    And I open the official test's subject
    And I edit the official test
    And I change the first question's "score" to "2"
    Given another edit sets the first question's score to 3 while my save receives <status>
    When I save the official test edits
    Then I should see "Changed by another administrator – reload"
    When I click the button "Reload"
    Then the first question's "score" should be "3" in the editor

    Examples:
      | status |
      | 409    |
      | 412    |
