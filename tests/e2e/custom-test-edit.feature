@custom-test-edit
Feature: Edit my custom test

  Scenario Outline: An author saves a test's details
    Given I use a <screen> screen
    And I am logged in as a student
    And my custom test is a draft
    When I open the custom test's detail page
    And I edit the custom test
    Then the custom test editor fits on the screen without an attempts warning
    When I change the custom test's title, description and subject
    And I click the button "Save draft"
    Then I see the draft save confirmation
    When I reload the page
    Then the custom test editor shows the updated title, description and subject

    Examples:
      | screen  |
      | desktop |
      | phone   |

  Scenario: Submitted attempts are counted and keep their scores
    Given I am logged in as a student
    And my published custom test has 2 submitted attempts and 1 in progress
    When I open the custom test's detail page
    And I edit the custom test
    Then I should see "2 attempts exist; past scores won't change"
    When I change the custom test's title, description and subject
    And I click the button "Save changes"
    Then the custom test detail shows the updated title, description and subject
    And the submitted attempts keep their saved scores

  Scenario: A student cannot edit someone else's test
    Given I am logged in as a student
    And someone else has published a custom test
    When I open the custom test from its subject page
    Then the custom test detail has no edit controls
    When I open the custom test editor directly
    Then I should see "Not authorized"

  @publication-checklist
  Scenario: The editor shows why a published test cannot be saved
    Given I am logged in as a student
    And my published custom test has 0 submitted attempts and 0 in progress
    When I open the custom test editor directly
    And I clear the custom test title
    And I request the publication results with "Save changes"
    Then the publication checklist shows "The test needs a title" and links to the Title field
    And the checklist matches every rule returned by the server
    When I reload the page
    Then the custom test editor shows the original title
