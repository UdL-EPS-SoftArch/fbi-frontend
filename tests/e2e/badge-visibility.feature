Feature: Show or hide my badges on my public profile
  In order to control which achievements others see
  As a student
  I want to choose which earned badges appear on my public profile

  Background:
    Given the student has earned a new badge
    And I am logged in as a student

  Scenario: A hidden badge leaves my public profile but stays in My badges
    When I visit "/me/badges"
    Then the new badge should be shown on my profile
    And visitors should see the new badge on the public profile of "demo"
    When I hide the new badge from my profile
    Then the new badge should be marked "Hidden"
    And visitors should not see the new badge on the public profile of "demo"
    When I reload the page
    Then the new badge should be marked "Hidden"
    When I show the new badge on my profile
    Then the new badge should be shown on my profile
    And visitors should see the new badge on the public profile of "demo"

  Scenario: A failed change puts the switch back and explains the error
    When I visit "/me/badges"
    And an administrator removes the new badge from the student
    And I hide the new badge from my profile
    Then I should see an error for the new badge
    And the new badge should be shown on my profile

  Scenario: The visibility switch fits on a phone
    Given I use a phone screen
    When I visit "/me/badges"
    Then the new badge should be shown on my profile
    And the page should not scroll horizontally
