Feature: Public profile page
  In order to see what a student shares on the platform
  As a platform user
  I want to view a student's public profile

  Background:
    Given "demo" has a public profile with a badge, a ranking position and a published custom test

  Scenario: A visitor sees only the public information of a student
    Given I am a visitor
    When I visit "/profiles/demo"
    Then I should see the heading "demo"
    And the profile should show the badge
    And the profile should show the global and subject positions
    And the profile should link to the published custom test
    And the profile should not show the email, attempts or results

  Scenario: A logged-in student sees no attempt history either
    Given I am logged in as a student
    When I visit "/profiles/demo"
    Then the profile should link to the published custom test
    And the profile should not show the email, attempts or results

  Scenario: An administrator has no public profile
    When I visit "/profiles/admin"
    Then I should see the heading "Profile not found"

  Scenario: The public profile fits on a phone
    Given I use a phone screen
    When I visit "/profiles/demo"
    Then the page should not scroll horizontally
