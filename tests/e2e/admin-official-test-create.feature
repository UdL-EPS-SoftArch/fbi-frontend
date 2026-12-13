Feature: Create an official test
  In order to give students validated exam content
  As an administrator
  I want to create official tests linked to a subject

  Background:
    Given I am logged in as an administrator
    And an active subject and an archived subject

  Scenario: An official test is created as a draft and opens in the editor
    When I visit "/admin"
    And I open "Official tests" from the administration sidebar
    And I open the active subject's official tests
    And I start a new official test
    Then the active subject should be chosen
    And the archived subject should not be offered
    When I fill in the official test details
    And I click the button "Create draft"
    Then the editor should show the official test details
    And I should see "This test has no questions yet."
    And the new official test should be a draft
    When I reload the page
    Then the editor should show the official test details

  Scenario: The subject is read-only once the test has recorded results
    Given a published official test with 1 submitted attempts and 0 in progress
    When I visit "/admin"
    And I open "Official tests" from the administration sidebar
    And I open the official test's subject
    And I edit the official test
    Then the subject should be read-only with an explanation

  Scenario: The new official test page fits on a phone
    Given I use a phone screen
    When I visit "/admin/official-tests/new"
    Then I should see the heading "New official test"
    And the page should not scroll horizontally
