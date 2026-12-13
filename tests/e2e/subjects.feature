Feature: Subjects list and subject page
  In order to find the tests and the leaderboard of a subject
  As a platform user
  I want to browse the subjects and open a subject page

  Background:
    Given there is an active subject with a published official test, a published custom test and a draft test
    And there is an active subject without published tests
    And there is an archived subject

  Scenario: A visitor sees every active subject with its published test count
    Given I am a visitor
    When I visit "/subjects"
    Then I should see the heading "Subjects"
    And I should see the subject with tests with 2 published tests
    And I should see the empty subject with 0 published tests
    And I should not see the archived subject

  Scenario: A subject page shows its public published tests and the leaderboard link
    Given I am a visitor
    When I open the subject with tests from the subjects list
    Then I should see the subject description
    And I should see the published tests with their badges:
      | Official test | Official |
      | Custom test   | Custom   |
    And I should not see the draft test
    And the "View leaderboard" link should lead to the subject leaderboard

  Scenario: A subject without published tests shows an empty state
    When I open the page of the empty subject
    Then I should see the empty state "No published tests yet"

  Scenario: An archived subject is not listed even for an administrator
    Given I am logged in as an administrator
    When I visit "/subjects"
    Then I should not see the archived subject
    When I open the page of the archived subject
    Then I should see the heading "Subject not available"

  Scenario: The subjects list fits on a phone
    Given I use a phone screen
    When I visit "/subjects"
    Then I should see the subject with tests with 2 published tests
    And the page should not scroll horizontally
