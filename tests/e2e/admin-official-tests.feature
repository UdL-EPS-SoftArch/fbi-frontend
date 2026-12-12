Feature: Publish an official test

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

  Scenario: An incomplete official test stays in draft and shows all failing rules
    Given an incomplete official draft without a recorded review
    When I open "Official tests" from the administration sidebar
    And I open the official draft's subject
    And I publish the official test
    And I confirm official publication
    Then the official publication checklist should show:
      | Question 1 needs at least two answer options |
      | Question 1 has no correct answer             |
    And the official test should be "Draft"
    When I reload the page
    Then the official test should be "Draft"
    And the official test should be absent from the public catalog
