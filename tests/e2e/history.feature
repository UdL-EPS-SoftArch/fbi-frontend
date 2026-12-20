Feature: My test history
  In order to follow my progress
  As a student
  I want to see my submitted attempts

  Background:
    Given "demo" has submitted an official test and then a practice test
    And I am logged in as a student

  Scenario: My submitted attempts are listed newest first with their details
    When I visit "/me/history"
    Then I should see the heading "My history"
    And my latest attempts should be:
      | test     | type     | score | correct | incorrect |
      | practice | Practice | 0 / 5 | 0       | 1         |
      | official | Official | 1 / 5 | 1       | 0         |
    And each of them should show the subject and today's date

  Scenario: Only my submitted attempts are listed
    Given "demo" has started the official test again without submitting it
    And an administrator has submitted an attempt of the official test
    When I visit "/me/history"
    Then the official test should be listed once

  Scenario: An attempt opens its results
    When I visit "/me/history"
    And I open the attempt of the official test
    Then I should see the heading "Results"
    And I should see the score "1 / 5"

  Scenario: An attempt on a withdrawn test is labelled
    Given an administrator withdraws the official test
    When I visit "/me/history"
    Then the attempt of the official test should say "Test withdrawn – not counting"
    And the attempt of the practice test should not say "Test withdrawn – not counting"

  Scenario: My history fits on a phone
    Given I use a phone screen
    When I visit "/me/history"
    Then the page should not scroll horizontally
